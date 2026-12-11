const { Router } = require('express');
const {
  CaptchaController,
} = require('../modules/captcha/controllers/captcha.controller');
const { handler } = require('../common/http/handler');

function createCaptchaRouter(services) {
  const router = Router();
  const controller = new CaptchaController(services.captcha, services.logger);
  router.get(
    '/',
    handler(200, (req, res) => controller.getCaptcha()),
  );
  return router;
}

module.exports = { createCaptchaRouter };
