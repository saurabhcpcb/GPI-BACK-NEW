const { Router } = require('express');
const { AppController } = require('../app.controller');
const { handler } = require('../common/http/handler');

function createAppRouter(services) {
  const router = Router();
  const controller = new AppController(services.app);
  router.get(
    '/',
    handler(200, (req, res) => controller.getHello()),
  );
  return router;
}

module.exports = { createAppRouter };
