const { Sequelize } = require('sequelize');
const { defineModels } = require('./models');
function createDatabase(url = process.env.DATABASE_URL) {
  if (!url) throw new Error('DATABASE_URL is required');
  return new Sequelize(url, {
    dialect: 'mysql',
    logging: false,
    timezone: '+00:00',
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    define: { freezeTableName: true },
  });
}
function createContext(url) {
  const sequelize = createDatabase(url);
  return { sequelize, models: defineModels(sequelize) };
}
module.exports = { createDatabase, createContext };
