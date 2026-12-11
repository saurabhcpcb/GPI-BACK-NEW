const { Router } = require('express');
const {
  MasterDataController,
} = require('../modules/master-data/controllers/master-data.controller');
const { handler, queryValue } = require('../common/http/handler');
const { validateInput } = require('../common/middleware/validate.middleware');
const { ListQueryDto } = require('../common/validation/list-query.dto');

function createMasterDataRouter(services) {
  const router = Router();
  const controller = new MasterDataController(services.masterData);
  router.get(
    '/user-roles',
    validateInput(ListQueryDto, 'query'),
    handler(200, (req, res) => controller.getUserRoles(res.locals.query)),
  );
  router.get(
    '/states',
    validateInput(ListQueryDto, 'query'),
    handler(200, (req, res) => controller.getStates(res.locals.query)),
  );
  router.get(
    '/districts',
    validateInput(ListQueryDto, 'query'),
    handler(200, (req, res) =>
      controller.getDistricts(
        queryValue(req, 'stateId'),
        queryValue(req, 'stateName'),
        res.locals.query,
      ),
    ),
  );
  router.get(
    '/tributaries',
    validateInput(ListQueryDto, 'query'),
    handler(200, (req, res) =>
      controller.getTributaries(res.locals.query),
    ),
  );
  router.get(
    '/operational-statuses',
    validateInput(ListQueryDto, 'query'),
    handler(200, (req, res) =>
      controller.getOperationalStatuses(res.locals.query),
    ),
  );

  router.get(
    '/functional-status',
    validateInput(ListQueryDto, 'query'),
    handler(200, (_req, res) =>
      controller.getInspectionLookup('functional_status', res.locals.query),
    ),
  );
  router.get(
    '/etp-status',
    validateInput(ListQueryDto, 'query'),
    handler(200, (_req, res) =>
      controller.getInspectionLookup('etp_status', res.locals.query),
    ),
  );
  router.get(
    '/production-unit',
    validateInput(ListQueryDto, 'query'),
    handler(200, (_req, res) =>
      controller.getInspectionLookup('production_unit', res.locals.query),
    ),
  );
  return router;
}

module.exports = { createMasterDataRouter };
