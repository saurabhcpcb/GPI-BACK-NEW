const { Router } = require('express');
const { ReportsController } = require('../modules/reports/reports.controller');
const { handler } = require('../common/http/handler');
const { validateInput } = require('../common/middleware/validate.middleware');
const { authenticate } = require('../common/middleware/auth.middleware');
const {
  ReportIndustryFilterDto,
  InspectionIndustryFilterDto,
} = require('../modules/reports/report-industry-filter.dto');
function createReportsRouter(services) {
  const router = Router();
  const controller = new ReportsController(services.reports);
  const authenticated = authenticate(
    services.db,
    services.redis,
    services.tokens,
    services.config,
  );
  router.use(authenticated);
  router.get(
    '/download',
    handler(200, (req) => controller.download(req)),
  );
  router.get(
    '/inspection-industries',
    validateInput(InspectionIndustryFilterDto, 'query'),
    handler(200, (req, res) =>
      controller.inspectionIndustries(req, res.locals.query),
    ),
  );
  router.get(
    '/inspection-counts',
    handler(200, (req) => controller.inspectionCounts(req)),
  );
  router.get(
    '/inspection-summary',
    handler(200, (req, res) => controller.inspectionSummary(req)),
  );
  router.get(
    '/industries',
    validateInput(ReportIndustryFilterDto, 'query'),
    handler(200, (req, res) => controller.industries(req, res.locals.query)),
  );
  return router;
}
module.exports = { createReportsRouter };
