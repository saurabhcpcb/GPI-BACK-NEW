require('dotenv/config');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { QueryTypes } = require('sequelize');
const { Umzug, SequelizeStorage } = require('umzug');
const { createDatabase } = require('./connection');

// Reverted sector-report migrations may still appear in legacy database history.
const retiredMigrationChecksums = new Map([
  [
    '20261119090000_sector_reports',
    [
      '26926ba989e1d81fa43c583214784f05e5bfb4cb2b3d00a9ff46ea20701d4614',
      '27821f61e581e2f98710784dc03ec45e9460617a2c2d96ad7ba75583279806b5',
    ],
  ],
  [
    '20261119120000_explicit_sector_report_fields',
    [
      '191e8d04862c2e23b3fe3d3f22a19ff3dc93523ad0316ff252e4cd304ed6bef1',
      '734e1e2838dbeb2c86d31d58be7bb71598db4c17cbb8f43967fe1e1fbd7bb7ec',
    ],
  ],
]);

function matchesHistoricalChecksum(file, expected) {
  const sql = fs.readFileSync(file);
  const sha256 = (value) => createHash('sha256').update(value).digest('hex');
  if (sha256(sql) === expected) return true;
  // Windows and Linux checkouts can represent the same migration with different line endings.
  const lf = sql.toString('utf8').replace(/\r\n/g, '\n');
  return (
    sha256(lf) === expected || sha256(lf.replace(/\n/g, '\r\n')) === expected
  );
}

async function migrate({ url, status = false, to, logger = console } = {}) {
  const sequelize = createDatabase(url);
  let connection;
  try {
    connection = await sequelize.connectionManager.getConnection();
    const query = (sql, options = {}) =>
      sequelize.query(sql, { connection, type: QueryTypes.SELECT, ...options });
    const [{ locked }] = await query(
      "SELECT GET_LOCK(CONCAT('gpi_migrate_', LEFT(SHA2(DATABASE(),256),40)), 30) AS locked",
    );
    if (Number(locked) !== 1)
      throw new Error('Another database migration is running');
    const storage = new SequelizeStorage({
      sequelize,
      tableName: 'SequelizeMeta',
    });
    const umzug = new Umzug({
      migrations: { glob: ['migrations/*/*.js', { cwd: __dirname }] },
      context: sequelize,
      storage,
      logger,
    });
    const [hasHistory] = await query(
      "SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='_prisma_migrations'",
    );
    const applied = new Set(await storage.executed());
    if (Number(hasHistory.total)) {
      const history = await query(
        'SELECT migration_name, checksum, finished_at, rolled_back_at FROM `_prisma_migrations` ORDER BY started_at',
      );
      for (const item of history) {
        if (item.rolled_back_at) continue;
        if (!item.finished_at)
          throw new Error(
            `Unfinished migration ${item.migration_name}; resolve it before adopting this database`,
          );
        const file = path.join(
          __dirname,
          'migrations',
          item.migration_name,
          `${item.migration_name}.sql`,
        );
        const retiredChecksums = retiredMigrationChecksums.get(
          item.migration_name,
        );
        if (!retiredChecksums && !fs.existsSync(file))
          throw new Error(
            `Unknown historical migration ${item.migration_name}`,
          );
        const checksumMatches = retiredChecksums
          ? retiredChecksums.includes(item.checksum)
          : matchesHistoricalChecksum(file, item.checksum);
        if (!checksumMatches)
          throw new Error(
            `Historical migration checksum differs: ${item.migration_name}`,
          );
        if (retiredChecksums) continue;
        const name = `${item.migration_name}.js`;
        if (!applied.has(name) && !status) {
          await storage.logMigration({ name });
          applied.add(name);
        }
      }
    } else if (!applied.size) {
      const tables = await query(
        "SELECT table_name FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name IN ('users','industries')",
      );
      if (tables.length)
        throw new Error(
          'Existing GPI tables have no migration history; automatic adoption requires the original migration history',
        );
    }
    if (status) {
      const executed = await umzug.executed(),
        pending = await umzug.pending();
      logger.info({
        executed: executed.map((x) => x.name),
        pending: pending.map((x) => x.name),
      });
      return { executed, pending };
    }
    await umzug.up(to ? { to } : undefined);
  } finally {
    if (connection) {
      try {
        await sequelize.query(
          "SELECT RELEASE_LOCK(CONCAT('gpi_migrate_', LEFT(SHA2(DATABASE(),256),40)))",
          { connection },
        );
      } finally {
        await sequelize.connectionManager.releaseConnection(connection);
      }
    }
    await sequelize.close();
  }
}
if (require.main === module)
  migrate({ status: process.argv[2] === 'status' }).catch((error) => {
    const detail =
      error.original?.code ||
      (error.message || 'Unknown failure').replace(
        /mysql:\/\/[^\s]+/gi,
        '[redacted connection]',
      );
    console.error('Migration failed:', detail);
    process.exitCode = 1;
  });
module.exports = { migrate };
