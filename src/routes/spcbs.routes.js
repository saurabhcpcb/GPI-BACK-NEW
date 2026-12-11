const { Router } = require('express');
const {
  SpcbController,
} = require('../modules/spcb/controllers/spcb.controller');
const { handler, integerParam } = require('../common/http/handler');
const { validateInput } = require('../common/middleware/validate.middleware');
const { authenticate } = require('../common/middleware/auth.middleware');
const { CreateSpcbDto } = require('../modules/spcb/dto/create-spcb.dto');
const { UpdateSpcbDto } = require('../modules/spcb/dto/update-spcb.dto');
const { ListQueryDto } = require('../common/validation/list-query.dto');
function createSpcbRouter(services) {
  const router = Router();
  const controller = new SpcbController(services.spcb);
  const authenticated = authenticate(
    services.db,
    services.redis,
    services.tokens,
    services.config,
  );
  router.use(authenticated);
  router.post(
    '/',
    validateInput(CreateSpcbDto, 'body'),
    handler(201, (req, res) => controller.create(res.locals.body)),
  );
  router.get(
    '/',
    validateInput(ListQueryDto, 'query'),
    handler(200, (req, res) => controller.findAll(res.locals.query)),
  );
  router.get(
    '/:id',
    handler(200, (req, res) => controller.findOne(integerParam(req, 'id'))),
  );
  router.put(
    '/:id',
    validateInput(UpdateSpcbDto, 'body'),
    handler(200, (req, res) =>
      controller.update(integerParam(req, 'id'), res.locals.body),
    ),
  );
  router.patch(
    '/:id/status',
    handler(200, (req, res) =>
      controller.toggleStatus(integerParam(req, 'id'), req.body?.['status']),
    ),
  );
  router.delete(
    '/:id',
    handler(200, (req, res) => controller.remove(integerParam(req, 'id'))),
  );
  return router;
}
module.exports = { createSpcbRouter };
