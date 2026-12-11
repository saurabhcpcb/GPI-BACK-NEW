const { createReadStream } = require('node:fs');
const { Readable } = require('node:stream');
const { extname } = require('node:path');
const { randomUUID } = require('node:crypto');
const { FileResponse } = require('../../common/http/file-response');
const { StreamResponse } = require('../../common/http/stream-response');
const { ApiResponse } = require('../../common/utils/api-response.util');
const { listResponse } = require('../../common/utils/list-response.util');
const {
  createEncryptedInspectionMediaPath,
} = require('./inspection-media-link');

async function* multipartMedia(boundary, inspectionId, items) {
  const manifestItems = items.map((item) => ({
    id: item.id,
    media_field: item.mediaField,
    mime_type: item.mimeType,
    size: item.size,
    created_at: item.createdAt,
    content_id: `media-${item.id}`,
    filename: `${item.mediaField}-${item.id}${extname(item.storageKey)}`,
  }));
  const manifest = {
    inspection_id: inspectionId,
    items: manifestItems,
  };
  yield Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=utf-8\r\nContent-ID: <manifest>\r\n\r\n${JSON.stringify(manifest)}\r\n`,
  );
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const filename = manifestItems[index].filename.replace(/["\r\n]/g, '_');
    const mimeType = /^[\w.+-]+\/[\w.+-]+$/.test(item.mimeType)
      ? item.mimeType
      : 'application/octet-stream';
    yield Buffer.from(
      `--${boundary}\r\nContent-Type: ${mimeType}\r\nContent-ID: <media-${item.id}>\r\nContent-Disposition: inline; filename="${filename}"\r\nContent-Length: ${item.size}\r\nX-Media-Field: ${item.mediaField}\r\n\r\n`,
    );
    for await (const chunk of createReadStream(item.path)) yield chunk;
    yield Buffer.from('\r\n');
  }
  yield Buffer.from(`--${boundary}--\r\n`);
}

class InspectionController {
  service;
  constructor(service) {
    this.service = service;
  }
  async assigned(req, query) {
    return listResponse(
      await this.service.assigned(req.user.id, query),
      'Assigned industries retrieved successfully',
    );
  }
  async create(req, dto) {
    return ApiResponse.success(
      await this.service.create(req.user.id, dto),
      'Inspection draft saved',
    );
  }
  async list(req, query) {
    return ApiResponse.success(await this.service.list(req.user.id, query));
  }
  async get(req, id) {
    const inspection = await this.service.get(req.user.id, id);
    const media = {
      photos: [],
      bypass_media: [],
      cooprational_media: [],
    };
    for (const item of inspection.photos ?? []) {
      const field = item.mediaField ?? 'photo';
      const group = field === 'photo' ? 'photos' : field;
      if (!media[group]) continue;
      const { encryptedUnitCode, encryptedPhotoId, expiresAt } =
        createEncryptedInspectionMediaPath(id, inspection.unitCode, item.id);
      media[group].push({
        ...item,
        url: `${req.baseUrl}/${encodeURIComponent(encryptedUnitCode)}/photos/${encodeURIComponent(encryptedPhotoId)}`,
        urlExpiresAt: expiresAt,
      });
    }
    return ApiResponse.success({
      ...inspection,
      photos: media.photos,
      bypass_media: media.bypass_media,
      cooprational_media: media.cooprational_media,
    });
  }
  async update(req, id, dto) {
    return ApiResponse.success(await this.service.update(req.user.id, id, dto));
  }
  async submit(req, id, dto) {
    return ApiResponse.success(
      await this.service.submit(req.user.id, id, dto.version),
      'Inspection submitted',
    );
  }
  async upload(req, id, files) {
    const result = await this.service.upload(req.user.id, id, files);
    const inspectionStatus = result.inspectionStatus ?? 'DRAFT';
    return {
      ...ApiResponse.success(
        result,
        inspectionStatus === 'SUBMITTED'
          ? 'Inspection media uploaded and inspection submitted'
          : 'Inspection media uploaded; inspection remains a draft',
      ),
      inspection_status: inspectionStatus,
      ...(result.submissionErrors && {
        submission_errors: result.submissionErrors,
      }),
    };
  }
  async photo(req, id, photoId) {
    const photo = await this.service.photo(req.user.id, id, photoId);
    return new FileResponse(photo.buffer, {
      type: photo.mimeType,
      disposition: 'attachment',
      length: photo.buffer.length,
    });
  }
  async publicPhoto(_req, inspectionId, unitCode, photoId) {
    const photo = await this.service.publicPhoto(
      inspectionId,
      unitCode,
      photoId,
    );
    return new FileResponse(photo.buffer, {
      type: photo.mimeType,
      disposition: 'inline',
      length: photo.buffer.length,
    });
  }
  async media(req, id) {
    const result = await this.service.media(req.user.id, id);
    const boundary = `inspection-${id}-${randomUUID()}`;
    return new StreamResponse(
      Readable.from(multipartMedia(boundary, id, result.items), {
        objectMode: false,
      }),
      { type: `multipart/mixed; boundary="${boundary}"` },
    );
  }
}

module.exports = { InspectionController };
