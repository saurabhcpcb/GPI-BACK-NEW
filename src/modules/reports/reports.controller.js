const { ApiResponse } = require('../../common/utils/api-response.util');
const { listResponse } = require('../../common/utils/list-response.util');
const { FileResponse } = require('../../common/http/file-response');
const { BadRequestException } = require('../../common/errors');
const { deflateRawSync } = require('node:zlib');

const STATIC_REPORTS = {
  inspection: {
    filename: 'inspection-report.xlsx',
    columns: ['Inspection ID', 'Unit Code', 'Inspection Date', 'Unit Status', 'ETP Status', 'Production Unit', 'Production Value', 'Inspection Status'],
  },
  full: {
    filename: 'full-report.xlsx',
    columns: ['Inspection ID', 'Unit Code', 'Industry Name', 'State', 'District', 'Inspection Date', 'Unit Status', 'ETP Status', 'Inspection Status'],
  },
};

function xmlEscape(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[character]);
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1)
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function createZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const nameBuffer = Buffer.from(name, 'utf8');
    const source = Buffer.from(content, 'utf8');
    const compressed = deflateRawSync(source);
    const checksum = crc32(source);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(source.length, 22);
    local.writeUInt16LE(nameBuffer.length, 26);
    localParts.push(local, nameBuffer, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(source.length, 24);
    central.writeUInt16LE(nameBuffer.length, 28);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuffer);
    offset += local.length + nameBuffer.length + compressed.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

function excelColumn(index) {
  let value = index + 1;
  let name = '';
  while (value) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
}

function inlineStringCell(reference, value) {
  return `<c r="${reference}" t="inlineStr"><is><t>${xmlEscape(value)}</t></is></c>`;
}

function createStaticExcelWorkbook(title, columns) {
  const lastColumn = excelColumn(columns.length - 1);
  const headerCells = columns
    .map((column, index) => inlineStringCell(`${excelColumn(index)}1`, column))
    .join('');
  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="${xmlEscape(title)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${lastColumn}2"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><sheetData><row r="1">${headerCells}</row><row r="2">${inlineStringCell('A2', 'No report data available yet')}</row></sheetData><mergeCells count="1"><mergeCell ref="A2:${lastColumn}2"/></mergeCells></worksheet>`;
  return createZip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', workbookXml],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', sheetXml],
  ]);
}

class ReportsController {
  reports;
  constructor(reports) {
    this.reports = reports;
  }
  async inspectionSummary(req) {
    return ApiResponse.success(
      await this.reports.inspectionSummary(req.user.id),
    );
  }
  async industries(req, filter) {
    return listResponse(
      await this.reports.industries(req.user.id, filter),
      'Success',
    );
  }
  async inspectionCounts(req) {
    return ApiResponse.success(
      await this.reports.inspectionCounts(req.user.id),
    );
  }
  async inspectionIndustries(req, filter) {
    return listResponse(
      await this.reports.inspectionIndustries(req.user.id, filter),
      'Success',
    );
  }
  download(req) {
    const type = req.query.type;
    const report = STATIC_REPORTS[type];
    if (!report)
      throw new BadRequestException(
        `Unsupported report type. Supported types: ${Object.keys(STATIC_REPORTS).join(', ')}`,
      );
    return new FileResponse(createStaticExcelWorkbook(type, report.columns), {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: `attachment; filename="${report.filename}"`,
    });
  }
}

module.exports = { ReportsController };
