const { Router } = require('express');
const { createAppRouter } = require('./app.routes');
const { createAuthRouter } = require('./auth.routes');
const { createCaptchaRouter } = require('./captcha.routes');
const { createIndustryRouter } = require('./industries.routes');
const { createInspectionRouter } = require('./inspections.routes');
const { createInstituteRouter } = require('./institutes.routes');
const { createMasterDataRouter } = require('./master-data.routes');
const { createReportsRouter } = require('./reports.routes');
const { createSectorRouter } = require('./sectors.routes');
const { createSpcbRouter } = require('./spcbs.routes');
const { createUserRouter } = require('./users.routes');

function createRouter(services) {
  const router = Router();
  router.use('/', createAppRouter(services));
  router.use('/auth', createAuthRouter(services));
  router.use('/auth/captcha', createCaptchaRouter(services));
  router.use('/industries', createIndustryRouter(services));
  router.use('/mobile/inspections', createInspectionRouter(services));
  router.use('/institutes', createInstituteRouter(services));
  router.use('/master-data', createMasterDataRouter(services));
  router.use('/reports', createReportsRouter(services));
  router.use('/sectors', createSectorRouter(services));
  router.use('/spcbs', createSpcbRouter(services));
  router.use('/users', createUserRouter(services));
  return router;
}

module.exports = { createRouter };
