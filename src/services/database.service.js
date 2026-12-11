const { createContext } = require('../../database/connection');
class DatabaseService {
  constructor(logger) {
    Object.assign(this, createContext());
    this.logger = logger;
  }
  async connect() {
    await this.sequelize.authenticate();
    this.logger.log(
      'Sequelize database connection established',
      'DatabaseService',
    );
  }
  async close() {
    await this.sequelize.close();
  }
}
module.exports = { DatabaseService };
