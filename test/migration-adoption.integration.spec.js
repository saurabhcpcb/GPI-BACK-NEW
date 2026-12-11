const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomBytes } = require('node:crypto');
const { QueryTypes } = require('sequelize');
const { createContext, createDatabase } = require('../database/connection');
const { migrate } = require('../database/migrate');
const enabled = process.env.GPI_TEST_DATABASE_URL ? describe : describe.skip;
jest.setTimeout(180000);
enabled('Sequelize migration adoption and JavaScript seeders', () => {
  it('adopts verified legacy history and preserves seeded passwords', async () => {
    const url = new URL(process.env.GPI_TEST_DATABASE_URL);
    if (
      !['127.0.0.1', 'localhost'].includes(url.hostname) ||
      !/^\/gpi_express_test_[a-z0-9_]+$/.test(url.pathname)
    )
      throw Error('Isolated local test database required');
    const databaseName = `gpi_express_test_adoption_${randomBytes(6).toString('hex')}`;
    const serverUrl = new URL(url);
    serverUrl.pathname = '/mysql';
    const server = createDatabase(serverUrl.toString());
    let db;
    const logger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
    };
    try {
      await server.query(`CREATE DATABASE \`${databaseName}\``);
      url.pathname = '/' + databaseName;
      await migrate({
        url: url.toString(),
        to: '20261111100000_drop_obsolete_inspection_request_index.js',
        logger,
      });
      db = createContext(url.toString());
      const q = (sql, options = {}) =>
        db.sequelize.query(sql, { type: QueryTypes.SELECT, ...options });
      const role = await db.models.userRole.create({ roleName: 'Admin' });
      await db.models.user.create({
        email: 'legacy@test.example',
        mobile: '8000000001',
        password: 'existing-hash',
        userRoleId: role.id,
      });
      // Emulate the historical migration metadata without retaining an old ORM dependency.
      await db.sequelize.query(
        'CREATE TABLE _prisma_migrations (migration_name VARCHAR(255), checksum VARCHAR(64), started_at DATETIME DEFAULT CURRENT_TIMESTAMP, finished_at DATETIME, rolled_back_at DATETIME)',
      );
      const history = await q('SELECT name FROM SequelizeMeta ORDER BY name');
      for (const { name } of history) {
        const migrationName = name.slice(0, -3);
        const sql = fs.readFileSync(
          path.join(
            __dirname,
            '../database/migrations',
            migrationName,
            migrationName + '.sql',
          ),
          'utf8',
        );
        // Simulate adoption after transferring the SQL between Windows and Linux.
        const historicalSql =
          migrationName === '20260805101115_users'
            ? sql.includes('\r\n')
              ? sql.replace(/\r\n/g, '\n')
              : sql.replace(/\n/g, '\r\n')
            : sql;
        const checksum = createHash('sha256')
          .update(historicalSql)
          .digest('hex');
        await db.sequelize.query(
          'INSERT INTO _prisma_migrations (migration_name,checksum,finished_at) VALUES (:migrationName,:checksum,NOW())',
          { replacements: { migrationName, checksum } },
        );
      }
      await db.sequelize.query('DELETE FROM SequelizeMeta');
      await db.sequelize.query(
        'ALTER TABLE field_inspections ADD COLUMN client_request_id VARCHAR(36) NOT NULL',
      );
      await migrate({ url: url.toString(), logger });
      expect((await q('SELECT name FROM SequelizeMeta')).length).toBe(22);
      const columns = await db.sequelize
        .getQueryInterface()
        .describeTable('field_inspections');
      expect(columns.client_request_id.allowNull).toBe(true);
      await migrate({ url: url.toString(), logger });
      expect(await db.models.user.count()).toBe(1);
      const {
        UserRoleSeeder,
      } = require('../database/seeders/user-role.seeder');
      const { UserSeeder } = require('../database/seeders/user.seeder');
      const {
        UserDetailSeeder,
      } = require('../database/seeders/user-detail.seeder');
      const { StateSeeder } = require('../database/seeders/state.seeder');
      const {
        TributarySeeder,
      } = require('../database/seeders/tributary.seeder');
      const {
        OperationalStatusSeeder,
      } = require('../database/seeders/operational-status.seeder');
      const { SectorSeeder } = require('../database/seeders/sector.seeder');
      for (const seeder of [
        UserRoleSeeder,
        UserSeeder,
        UserDetailSeeder,
        StateSeeder,
        TributarySeeder,
        OperationalStatusSeeder,
        SectorSeeder,
      ])
        await seeder.seed(db);
      const {
        DemoUserSeeder,
      } = require('../database/seeders/demo-user.seeder');
      const { IndustrySeeder } = require('../database/seeders/industry.seeder');
      await DemoUserSeeder.seed(db, 'Isolated-demo-2026');
      const firstDemoIndustries = await IndustrySeeder.seed(db);
      expect(firstDemoIndustries.length).toBeGreaterThan(0);
      const secondDemoIndustries = await IndustrySeeder.seed(db);
      expect(secondDemoIndustries.map((row) => row.id)).toEqual(
        firstDemoIndustries.map((row) => row.id),
      );
      const admin = await db.models.user.findOne({
        where: { email: 'cpcb.it@gmail.com' },
      });
      await admin.update({ password: 'preserved-existing-hash' });
      await UserSeeder.seed(db);
      expect((await admin.reload()).password).toBe('preserved-existing-hash');
      await db.sequelize.query(
        "UPDATE _prisma_migrations SET checksum='invalid' WHERE migration_name='20260805101115_users'",
      );
      await expect(migrate({ url: url.toString(), logger })).rejects.toThrow(
        'checksum differs',
      );
    } finally {
      if (db) await db.sequelize.close();
      await server.query(`DROP DATABASE \`${databaseName}\``);
      await server.close();
    }
  });
});
