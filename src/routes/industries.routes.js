const { Router } = require('express');
const {
  IndustryController,
} = require('../modules/industry/controllers/industry.controller');
const { handler, integerParam } = require('../common/http/handler');
const { validateInput } = require('../common/middleware/validate.middleware');
const { authenticate } = require('../common/middleware/auth.middleware');
const {
  CreateIndustryDto,
} = require('../modules/industry/dto/create-industry.dto');
const {
  UpdateIndustryDto,
} = require('../modules/industry/dto/update-industry.dto');
const {
  IndustryListDto,
} = require('../modules/industry/dto/industry-list.dto');
function createIndustryRouter(services) {
  const router = Router();
  const controller = new IndustryController(services.industry, services.access);
  const authenticated = authenticate(
    services.db,
    services.redis,
    services.tokens,
    services.config,
  );
  router.use(authenticated);
  router.post(
    '/',
    validateInput(CreateIndustryDto, 'body'),
    handler(201, (req, res) => controller.create(req, res.locals.body)),
  );
  router.get(
    '/',
    validateInput(IndustryListDto, 'query'),
    handler(200, (req, res) =>
      controller.findAll(req, res.locals.query),
    ),
  );
  router.get(
    '/:id',
    handler(200, (req, res) =>
      controller.findOne(req, integerParam(req, 'id')),
    ),
  );
  router.put(
    '/:id',
    validateInput(UpdateIndustryDto, 'body'),
    handler(200, (req, res) =>
      controller.update(req, integerParam(req, 'id'), res.locals.body),
    ),
  );
  router.patch(
    '/:id/status',
    handler(200, (req, res) =>
      controller.toggleStatus(
        req,
        integerParam(req, 'id'),
        req.body?.['status'],
      ),
    ),
  );
  router.delete(
    '/:id',
    handler(200, (req, res) => controller.remove(req, integerParam(req, 'id'))),
  );
  return router;
}
module.exports = { createIndustryRouter };
