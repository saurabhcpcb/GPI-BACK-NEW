require('dotenv/config');
const { createServer } = require('node:http');
const { createApp } = require('./app');
const { ConfigService } = require('./config/config.service');
const { createServices } = require('./container');
const { createRouter } = require('./routes');
async function startServer() {
  const config = new ConfigService();
  config.validateStartup();
  const services = createServices(config);
  const server = createServer(createApp(services, createRouter(services)));
  try {
    await services.db.connect();
    services.redis.initialize();
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(Number(config.get('PORT', '3000')), '0.0.0.0', () => {
        server.removeListener('error', reject);
        resolve();
      });
    });
  } catch (error) {
    services.redis.close();
    await services.db.close();
    services.logger.close();
    throw error;
  }
  services.logger.log(
    `Express API listening on port ${config.get('PORT', '3000')}`,
    'Server',
  );
  let closing;
  const shutdown = () =>
    (closing ??= (async () => {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      services.redis.close();
      await services.db.close();
      services.logger.close();
    })());
  return { server, shutdown };
}
if (require.main === module) {
  startServer()
    .then(({ shutdown }) => {
      const stop = () => {
        shutdown().catch((error) => {
          console.error(error);
          process.exitCode = 1;
        });
      };
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
    })
    .catch((error) => {
      console.error(
        error instanceof Error ? error.message : 'Server startup failed',
      );
      process.exitCode = 1;
    });
}
module.exports = { startServer };
