require('reflect-metadata');
const express = require('express');
const cors = require('cors');
const { createRouter } = require('./routes');
const { formatApiDateTime } = require('./common/utils/date-time.util');
const {
  errorHandler,
  notFound,
} = require('./common/middleware/error.middleware');

function createApp(services, router = createRouter(services)) {
  const app = express();
  app.disable('x-powered-by');
  app.set('json replacer', (_key, value) => formatApiDateTime(value));
  app.use(cors());
  const limit = services.config.get('JSON_BODY_LIMIT');
  app.use(express.json({ limit }));
  app.use(express.urlencoded({ extended: true, limit }));
  app.use('/api', router);
  app.use(notFound);
  app.use(errorHandler(services.logger));
  return app;
}

module.exports = { createApp };
