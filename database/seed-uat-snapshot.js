require('dotenv/config');
const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const { Transaction } = require('sequelize');
const { createContext } = require('./connection');
const snapshotPath = path.join(__dirname, 'uat-snapshot.json');

// Parent tables precede dependents so MySQL can enforce every foreign key.
const modelOrder = [
  'userRole',
  'state',
  'district',
  'sector',
  'tributary',
  'operationalStatus',
  'institute',
  'spcb',
  'user',
  'userDetail',
  'industry',
  'fieldInspection',
  'inspectionPhoto',
];

const locationReferences = { state: 'state', district: 'district' };
const referencesByModel = {
  district: { stateId: 'state' },
  institute: locationReferences,
  spcb: { state: 'state' },
  user: { userRoleId: 'userRole' },
  userDetail: {
    ...locationReferences,
    userId: 'user',
    createdBy: 'user',
    updatedBy: 'user',
    instituteId: 'institute',
    spcbId: 'spcb',
    sectorId: 'sector',
  },
  industry: {
    ...locationReferences,
    sectorId: 'sector',
    allocatedToId: 'user',
    allocatedInstituteId: 'institute',
  },
  fieldInspection: { inspectorId: 'user', instituteId: 'institute' },
  inspectionPhoto: { inspectionId: 'fieldInspection' },
};

async function insertSnapshot(target, snapshot, passwordHash, transaction) {
  const insertedIds = new Map();
  for (const [name, rows] of snapshot) {
    const model = target.models[name];
    const ids = new Map();
    insertedIds.set(name, ids);
    for (const { id, ...values } of rows) {
      for (const [field, parent] of Object.entries(
        referencesByModel[name] || {},
      )) {
        const sourceId = values[field];
        if (sourceId == null) continue;
        // Legacy location fields may contain names instead of stringified IDs.
        const isLocation = field === 'state' || field === 'district';
        if (isLocation && !/^\d+$/.test(String(sourceId))) continue;
        const targetId = insertedIds.get(parent).get(String(sourceId));
        if (targetId === undefined) {
          throw new Error(
            `Missing snapshot reference for ${model.tableName}.${field}`,
          );
        }
        values[field] =
          typeof sourceId === 'string' ? String(targetId) : targetId;
      }
      if (name === 'user') values.password = passwordHash;
      let inserted;
      try {
        inserted = await model.create(values, { transaction });
      } catch (error) {
        if (error.original?.code !== 'ER_NO_DEFAULT_FOR_FIELD') throw error;
        const field = /Field '([a-zA-Z0-9_]+)'/.exec(
          error.original.sqlMessage,
        )?.[1];
        throw new Error(
          `MySQL requires a value for ${model.tableName}${field ? `.${field}` : ''}. Check the target schema and its triggers.`,
        );
      }
      ids.set(String(id), inserted.id);
    }
  }
}

async function databaseIdentity(db) {
  const [[identity]] = await db.sequelize.query(
    'SELECT @@server_uuid AS serverId, DATABASE() AS schemaName',
  );
  return identity;
}

async function verifyTargetDependencies(target, transaction) {
  const tables = modelOrder.map((name) => target.models[name].tableName);
  const [references] = await target.sequelize.query(
    `SELECT DISTINCT TABLE_SCHEMA AS schemaName, TABLE_NAME AS tableName
     FROM information_schema.KEY_COLUMN_USAGE
     WHERE REFERENCED_TABLE_SCHEMA = DATABASE()
       AND REFERENCED_TABLE_NAME IN (:tables)
       AND (TABLE_SCHEMA <> DATABASE() OR TABLE_NAME NOT IN (:tables))`,
    { replacements: { tables }, transaction },
  );
  if (references.length) {
    const { schemaName, tableName } = references[0];
    throw new Error(
      `UAT table ${schemaName}.${tableName} references the snapshot tables`,
    );
  }
}

async function verifyTargetColumns(target, transaction) {
  const models = modelOrder.map((name) => target.models[name]);
  const [columns] = await target.sequelize.query(
    `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName,
            IS_NULLABLE AS isNullable, COLUMN_DEFAULT AS defaultValue, EXTRA AS extra
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (:tables)`,
    {
      replacements: { tables: models.map((model) => model.tableName) },
      transaction,
    },
  );

  const problems = [];
  for (const model of models) {
    const actual = columns.filter(
      (column) => column.tableName === model.tableName,
    );
    if (!actual.length) {
      problems.push(`missing table ${model.tableName}`);
      continue;
    }
    const expected = new Set(
      Object.values(model.rawAttributes).map(({ field }) => field),
    );
    for (const column of actual) {
      if (
        !expected.has(column.columnName) &&
        column.isNullable === 'NO' &&
        column.defaultValue === null &&
        !/auto_increment|(?:virtual|stored) generated/i.test(column.extra)
      ) {
        problems.push(
          `unexpected required column ${model.tableName}.${column.columnName}`,
        );
      }
    }
    for (const field of expected) {
      if (!actual.some((column) => column.columnName === field)) {
        problems.push(`missing column ${model.tableName}.${field}`);
      }
    }
    const id = actual.find(
      (column) => column.columnName === model.primaryKeyField,
    );
    if (id && !id.extra.includes('auto_increment')) {
      problems.push(
        `${model.tableName}.${id.columnName} must be auto-incrementing`,
      );
    }
  }
  if (problems.length) {
    throw new Error(
      `Target schema does not match Express: ${problems.join('; ')}. Apply pending migrations with npm run db:migrate:deploy and retry.`,
    );
  }
}

async function readSnapshot(source) {
  const options = {
    readOnly: true,
    isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ,
  };
  return source.sequelize.transaction(options, async (transaction) => {
    const snapshot = new Map();
    for (const name of modelOrder) {
      snapshot.set(
        name,
        await source.models[name].findAll({
          raw: true,
          transaction,
          ...(name === 'user' && { attributes: { exclude: ['password'] } }),
        }),
      );
    }
    return snapshot;
  });
}

async function readSnapshotFile() {
  try {
    const data = JSON.parse(await fs.readFile(snapshotPath, 'utf8'));
    if (
      data.version !== 1 ||
      typeof data.source?.serverId !== 'string' ||
      typeof data.source?.schemaName !== 'string' ||
      !modelOrder.every((name) => Array.isArray(data.tables?.[name]))
    ) {
      throw new Error('Invalid UAT snapshot file');
    }
    return {
      source: data.source,
      snapshot: new Map(modelOrder.map((name) => [name, data.tables[name]])),
    };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function main() {
  const mode = process.argv[2];
  const preview = mode === '--preview';
  const exporting = mode === '--export';
  if (process.argv.length > 3 || (mode && !preview && !exporting)) {
    throw new Error(
      'Usage: node database/seed-uat-snapshot.js [--preview|--export]',
    );
  }

  const targetUrl = process.env.DATABASE_URL;
  const sourceUrl =
    process.env.SOURCE_DATABASE_URL ||
    (preview || exporting ? targetUrl : undefined);
  const password = process.env.DEMO_USER_PASSWORD;
  if (!preview && !exporting && !targetUrl) {
    throw new Error('Set DATABASE_URL to the UAT database');
  }
  if (
    !preview &&
    !exporting &&
    (!password || password.length < 8 || Buffer.byteLength(password) > 72)
  ) {
    throw new Error(
      'Set DEMO_USER_PASSWORD to the password you will use for login (at least 8 characters and at most 72 bytes)',
    );
  }
  let source;
  let target;
  try {
    let data = exporting ? null : await readSnapshotFile();
    if (!data) {
      if (!sourceUrl) {
        throw new Error(
          'Copy database/uat-snapshot.json to UAT or set SOURCE_DATABASE_URL',
        );
      }
      source = createContext(sourceUrl);
      data = {
        source: await databaseIdentity(source),
        snapshot: await readSnapshot(source),
      };
    }
    const { source: sourceIdentity, snapshot } = data;
    if (exporting) {
      await fs.writeFile(
        snapshotPath,
        JSON.stringify(
          {
            version: 1,
            source: sourceIdentity,
            tables: Object.fromEntries(snapshot),
          },
          null,
          2,
        ) + '\n',
        { flag: 'wx', mode: 0o600 },
      );
      console.log('Exported database/uat-snapshot.json.');
    } else if (!preview) {
      target = createContext(targetUrl);
      const hash = await bcrypt.hash(password, 10);
      await target.sequelize.transaction(
        { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
        async (transaction) => {
          await verifyTargetColumns(target, transaction);
          await verifyTargetDependencies(target, transaction);
          // Keep deletion and insertion atomic. MySQL TRUNCATE commits implicitly.
          for (const name of [...modelOrder].reverse()) {
            await target.models[name].destroy({ where: {}, transaction });
          }
          await insertSnapshot(target, snapshot, hash, transaction);
        },
      );
    }

    console.table(
      Array.from(snapshot, ([name, rows]) => ({
        table: (source || target)?.models[name].tableName || name,
        rows: rows.length,
      })),
    );
    if (!exporting)
      console.log(preview ? 'Preview complete.' : 'UAT snapshot seeded.');
  } finally {
    await Promise.all([source?.sequelize.close(), target?.sequelize.close()]);
  }
}

main().catch((error) => {
  // Database-driver errors can carry SQL with source data. Print only their codes.
  console.error(
    'UAT snapshot failed:',
    error.original?.code ||
      (error instanceof SyntaxError
        ? 'Invalid snapshot JSON'
        : error.sql
          ? error.name
          : error.message),
  );
  process.exitCode = 1;
});
