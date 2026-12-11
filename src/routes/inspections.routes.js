const { Router } = require('express');
const {
  InspectionController,
} = require('../modules/inspections/inspection.controller');
const { handler, integerParam } = require('../common/http/handler');
const { validateInput } = require('../common/middleware/validate.middleware');
const { authenticate } = require('../common/middleware/auth.middleware');
const {
  CreateInspectionDto,
  InspectionListDto,
  SubmitInspectionDto,
  UpdateInspectionDto,
} = require('../modules/inspections/inspection.dto');
const {
  decryptInspectionMediaPath,
} = require('../modules/inspections/inspection-media-link');
const multer = require('multer');
function createInspectionRouter(services) {
  const router = Router();
  const controller = new InspectionController(services.inspection);
  const authenticated = authenticate(
    services.db,
    services.redis,
    services.tokens,
    services.config,
  );
  router.get(
    '/:encryptedUnitCode/photos/:encryptedPhotoId',
    (req, _res, next) => {
      const mediaPath = decryptInspectionMediaPath(
        req.params.encryptedUnitCode,
        req.params.encryptedPhotoId,
      );
      if (!mediaPath) return next('route');
      req.inspectionMediaPath = mediaPath;
      next();
    },
    handler(200, (req, res) =>
      controller.publicPhoto(
        req,
        req.inspectionMediaPath.inspectionId,
        req.inspectionMediaPath.unitCode,
        req.inspectionMediaPath.photoId,
      ),
    ),
  );
  router.use(authenticated);
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024, files: 9, fields: 0, parts: 10 },
  });
  router.get(
    '/assigned-industries',
    validateInput(InspectionListDto, 'query'),
    handler(200, (req, res) => controller.assigned(req, res.locals.query)),
  );
  router.post(
    '/',
    validateInput(CreateInspectionDto, 'body'),
    handler(200, (req, res) => controller.create(req, res.locals.body)),
  );
  router.get(
    '/',
    validateInput(InspectionListDto, 'query'),
    handler(200, (req, res) => controller.list(req, res.locals.query)),
  );
  router.get(
    '/:id',
    handler(200, (req, res) => controller.get(req, integerParam(req, 'id'))),
  );
  router.patch(
    '/:id',
    validateInput(UpdateInspectionDto, 'body'),
    handler(200, (req, res) =>
      controller.update(req, integerParam(req, 'id'), res.locals.body),
    ),
  );
  router.post(
    '/:id/submit',
    validateInput(SubmitInspectionDto, 'body'),
    handler(200, (req, res) =>
      controller.submit(req, integerParam(req, 'id'), res.locals.body),
    ),
  );
  router.post(
    '/:id/photos',
    upload.fields([
      { name: 'photo', maxCount: 5 },
      { name: 'bypass_media', maxCount: 2 },
      { name: 'cooprational_media', maxCount: 2 },
    ]),
    handler(200, (req, res) =>
      controller.upload(
        req,
        integerParam(req, 'id'),
        Object.entries(req.files ?? {}).flatMap(([mediaField, files]) =>
          files.map((file) => ({ ...file, mediaField })),
        ),
      ),
    ),
  );
  router.get(
    '/:id/photos/:photoId',
    handler(200, (req, res) =>
      controller.photo(
        req,
        integerParam(req, 'id'),
        integerParam(req, 'photoId'),
      ),
    ),
  );
  router.get(
    '/:id/media',
    handler(200, (req, res) =>
      controller.media(req, integerParam(req, 'id')),
    ),
  );
  return router;
}
module.exports = { createInspectionRouter };
