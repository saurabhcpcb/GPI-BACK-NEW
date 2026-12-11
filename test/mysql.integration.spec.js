const {
  plain,
  createAndFetch,
  updateAndFetch,
  destroyAndFetch,
} = require('../src/database/query-helpers');
const { spawnSync } = require('node:child_process');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../src/app');
const { createServices } = require('../src/container');
const { ConfigService } = require('../src/config/config.service');
const { DatabaseService } = require('../src/services/database.service');
const { MemoryRedis } = require('./support/memory-redis');
jest.setTimeout(120000);
const databaseTests = process.env.GPI_TEST_DATABASE_URL
  ? describe
  : describe.skip;
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7XkAAAAASUVORK5CYII=',
  'base64',
);
databaseTests('Express APIs with isolated MySQL', () => {
  let db;
  let services;
  let app;
  let redis;
  let storageRoot;
  let instituteId;
  let officerId;
  let officerRoleId;
  let stateId;
  let accessToken;
  let officerToken;
  let outsiderToken;
  const email = { sendMail: jest.fn().mockResolvedValue(true) };
  const sms = { sendSms: jest.fn().mockResolvedValue('402,MsgID=test') };
  const logger = {
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    close: jest.fn(),
  };
  const settings = {
    NODE_ENV: 'test',
    JWT_SECRET: 'integration-access-secret',
    JWT_REFRESH_SECRET: 'integration-refresh-secret',
    AUTH_OTP_MODE: 'development',
    SMS_LOGIN_TEMPLATE_ID: 'test-template',
    SMS_LOGIN_TEMPLATE: 'Test OTP {otp}',
  };
  beforeAll(async () => {
    const url = new URL(process.env.GPI_TEST_DATABASE_URL);
    if (
      !['127.0.0.1', 'localhost'].includes(url.hostname) ||
      !/^\/gpi_express_test_[a-z0-9_]+$/.test(url.pathname)
    ) {
      throw new Error(
        'Integration tests require a local database named gpi_express_test_<name>',
      );
    }
    process.env.DATABASE_URL = url.toString();
    const migration = spawnSync(
      process.execPath,
      [resolve('database/migrate.js')],
      { env: process.env, encoding: 'utf8' },
    );
    if (migration.status !== 0)
      throw new Error(migration.stderr || migration.stdout);
    storageRoot = await mkdtemp(join(tmpdir(), 'gpi-express-inspections-'));
    process.env.INSPECTION_UPLOAD_DIR = storageRoot;
    db = new DatabaseService(logger);
    await db.connect();
    const config = new ConfigService(settings);
    redis = new MemoryRedis(config, logger);
    services = createServices(config, {
      db: db,
      redis,
      logger,
      email: email,
      sms: sms,
    });
    app = createApp(services);
    const admin = await createAndFetch(
      db.models.userRole,
      { roleName: 'Admin' },
      {
        transaction: db.transaction,
      },
    );
    const instituteRole = await createAndFetch(
      db.models.userRole,
      { roleName: 'Institute' },
      {
        transaction: db.transaction,
      },
    );
    officerRoleId = instituteRole.id;
    const owner = await createAndFetch(
      db.models.user,
      {
        email: 'owner@example.com',
        mobile: '9876543210',
        password: await bcrypt.hash('secret123', 4),
        userRoleId: admin.id,
      },
      {
        transaction: db.transaction,
      },
    );
    const institute = await createAndFetch(
      db.models.institute,
      {
        name: 'Primary institute',
        email: 'institute@example.com',
        address: 'Test address',
        state: 'Test State',
        district: 'Test District',
        pincode: '123456',
      },
      {
        transaction: db.transaction,
      },
    );
    instituteId = institute.id;
    const other = await createAndFetch(
      db.models.institute,
      {
        name: 'Other institute',
        email: 'other@example.com',
        address: 'Test address',
        state: 'Test State',
        district: 'Test District',
        pincode: '123456',
      },
      {
        transaction: db.transaction,
      },
    );
    const officer = await createAndFetch(
      db.models.user,
      {
        email: 'officer@example.com',
        mobile: '9876543211',
        password: 'test',
        userRoleId: instituteRole.id,
      },
      {
        transaction: db.transaction,
      },
    );
    officerId = officer.id;
    await db.models.userDetail.create({ userId: officer.id, instituteId });
    const outsider = await createAndFetch(
      db.models.user,
      {
        email: 'outsider@example.com',
        mobile: '9876543212',
        password: 'test',
        userRoleId: instituteRole.id,
      },
      {
        transaction: db.transaction,
      },
    );
    await db.models.userDetail.create({
      userId: outsider.id,
      instituteId: other.id,
    });
    const state = await createAndFetch(
      db.models.state,
      {
        name: 'Test State',
      },
      {
        transaction: db.transaction,
      },
    );
    stateId = state.id;
    await db.models.district.create({ stateId, name: 'Test District' });
    await createAndFetch(
      db.models.tributary,
      { name: 'Ganga' },
      {
        transaction: db.transaction,
      },
    );
    await createAndFetch(
      db.models.operationalStatus,
      { name: 'Operational', code: 'OPERATIONAL' },
      {
        transaction: db.transaction,
      },
    );
    accessToken = services.tokens.sign(
      { sub: owner.id, email: owner.email },
      { secret: settings.JWT_SECRET, expiresIn: '1h' },
    );
    officerToken = services.tokens.sign(
      { sub: officer.id, email: officer.email },
      { secret: settings.JWT_SECRET, expiresIn: '1h' },
    );
    outsiderToken = services.tokens.sign(
      { sub: outsider.id, email: outsider.email },
      { secret: settings.JWT_SECRET, expiresIn: '1h' },
    );
  });
  afterAll(async () => {
    await db?.close();
    redis?.close();
    if (storageRoot) await rm(storageRoot, { recursive: true, force: true });
  });
  async function login(target = app) {
    const captcha = (await request(target).get('/api/auth/captcha').expect(200))
      .body.data;
    return request(target)
      .post('/api/auth/login')
      .send({
        email: 'owner@example.com',
        password: 'secret123',
        captchaId: captcha.captcha_id,
        captchaCode: captcha.captcha,
      })
      .expect(200);
  }
  it('runs captcha, OTP, token rotation, profile and logout through the original URLs', async () => {
    await login();
    const verified = (
      await request(app)
        .post('/api/auth/verify-otp')
        .send({ email: 'owner@example.com', otp: '123456' })
        .expect(200)
    ).body.data;
    expect(verified.user).not.toHaveProperty('password');
    await request(app)
      .post('/api/auth/verify-otp')
      .send({ email: 'owner@example.com', otp: '123456' })
      .expect(401);
    await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${verified.access_token}`)
      .expect(200);
    const rotated = (
      await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: verified.refresh_token })
        .expect(200)
    ).body.data;
    await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: verified.refresh_token })
      .expect(401);
    await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${rotated.access_token}`)
      .send({ refreshToken: rotated.refresh_token })
      .expect(200);
    await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${rotated.access_token}`)
      .expect(401);
  });
  it('uses generated and delivered OTPs in production mode', async () => {
    const config = new ConfigService({
      ...settings,
      NODE_ENV: 'production',
      AUTH_OTP_MODE: 'production',
    });
    const production = createApp(
      createServices(config, {
        db: db,
        redis,
        logger,
        email: email,
        sms: sms,
      }),
    );
    await login(production);
    expect(sms.sendSms).toHaveBeenCalled();
    expect(await redis.get('login_otp:owner@example.com')).toMatch(/^\d{6}$/);
    await redis.set('login_otp:owner@example.com', '654321', 300);
    await request(production)
      .post('/api/auth/verify-otp')
      .send({ email: 'owner@example.com', otp: '123456' })
      .expect(401);
    await request(production)
      .post('/api/auth/verify-otp')
      .send({ email: 'owner@example.com', otp: '654321' })
      .expect(200);
  });
  it('serves all master-data APIs from MySQL', async () => {
    for (const path of [
      'user-roles',
      'states',
      'tributaries',
      'operational-statuses',
    ]) {
      const response = await request(app)
        .get(`/api/master-data/${path}`)
        .expect(200);
      expect(response.body.data.length).toBeGreaterThan(0);
    }
    const districts = await request(app)
      .get('/api/master-data/districts')
      .query({ stateId })
      .expect(200);
    expect(districts.body.data[0].name).toBe('Test District');
  });
  it('creates, updates, toggles and deletes management records', async () => {
    const examples = {
      sectors: { name: 'CRUD sector', status: true },
      institutes: {
        name: 'CRUD institute',
        email: 'crud-institute@example.com',
        address: 'Address',
        state: 'Test State',
        district: 'Test District',
        pincode: '123456',
        status: true,
      },
      spcbs: {
        name: 'CRUD SPCB',
        email: 'crud-spcb@example.com',
        address: 'Address',
        state: 'Test State',
        contactNo: '9876543213',
        status: true,
      },
    };
    for (const [module, data] of Object.entries(examples)) {
      const created = (
        await request(app)
          .post(`/api/${module}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(data)
          .expect(201)
      ).body.data;
      await request(app)
        .get(`/api/${module}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      await request(app)
        .put(`/api/${module}/${created.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Updated name' })
        .expect(200);
      await request(app)
        .patch(`/api/${module}/${created.id}/status`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: false })
        .expect(200);
      await request(app)
        .delete(`/api/${module}/${created.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      await request(app)
        .get(`/api/${module}/${created.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    }
    const user = (
      await request(app)
        .post('/api/users/create')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          fName: 'Created',
          designation: 'Inspector',
          email: 'created@example.com',
          mobile: '9876543214',
          userRoleId: officerRoleId,
          instituteId,
          password: 'secret123',
          confirmPassword: 'secret123',
          address: 'Address',
          state: 'Test State',
          district: 'Test District',
          pincode: '123456',
          status: true,
        })
        .expect(201)
    ).body.data;
    expect(email.sendMail).toHaveBeenCalled();
    await request(app)
      .put(`/api/users/${user.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ fName: 'Updated' })
      .expect(200);
    await request(app)
      .patch(`/api/users/${user.id}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: false })
      .expect(200);
    await request(app)
      .delete(`/api/users/${user.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
  });
  it('runs mobile inspection, photos and summary/report filters against saved data', async () => {
    const sector = (
      await request(app)
        .post('/api/sectors')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Chemical', status: true })
        .expect(201)
    ).body.data;
    const unitCode = 'EXPRESS-chemical';
    const industry = (
      await request(app)
        .post('/api/industries')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Chemical industry',
          unitCode,
          state: 'Test State',
          district: 'Test District',
          regionalOffice: 'Test RO',
          sectorId: sector.id,
          operationalStatus: 'Operational',
          tributary: 'Ganga',
          allocatedInstituteId: instituteId,
          allocatedToId: officerId,
          status: true,
        })
        .expect(201)
    ).body.data;
    await request(app)
      .get(`/api/industries/${industry.id}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    await request(app)
      .get(`/api/industries/${industry.id}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect(404);
    const date = new Date(Date.now() - 86400000).toISOString();
    const day = date.slice(0, 10).split('-').reverse().join('-');
    let inspection = (
      await request(app)
        .post('/api/mobile/inspections')
        .set('Authorization', `Bearer ${officerToken}`)
        .send({
          unit_code: 'EXPRESS-chemical',
          inspection_date: `${day} 10:03:40`,
          unit_status: 'FUNCTIONAL',
          etp_status: 'FUNCTIONAL',
          production_unit: 'TPD',
          production_value: 0,
          bypass_observed: false,
          latitude: 26.54,
          longitude: 80.31,
          gps_accuracy_meters: 5,
          location_captured_at: date,
        })
        .expect(200)
    ).body.data;
    const url = `/api/mobile/inspections/${inspection.id}`;
    const photos = (
      await request(app)
        .post(`${url}/photos`)
        .set('Authorization', `Bearer ${officerToken}`)
        .attach('photo', png, 'photo.png')
        .expect(200)
    ).body.data;
    const downloaded = await request(app)
      .get(`${url}/photos/${photos[0].id}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    expect(downloaded.body).toEqual(png);
    await request(app)
      .get(url)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect(404);
    inspection = (
      await request(app)
        .get(url)
        .set('Authorization', `Bearer ${officerToken}`)
        .expect(200)
    ).body.data;
    expect(inspection.industry).toMatchObject({
      sector: 'Chemical',
      address: 'Test District, Test State',
    });
    inspection = (
      await request(app)
        .patch(url)
        .set('Authorization', `Bearer ${officerToken}`)
        .send({
          version: inspection.version,
          specific_observation: 'Test inspection',
        })
        .expect(200)
    ).body.data;
    await request(app)
      .post(`${url}/submit`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ version: inspection.version })
      .expect(200);
    await request(app)
      .get('/api/mobile/inspections/assigned-industries')
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    const inspectionList = await request(app)
      .get('/api/mobile/inspections')
      .set('Authorization', `Bearer ${officerToken}`)
      .query({ from: day, to: day, status: 'SUBMITTED' })
      .expect(200);
    for (const search of ['EXPRESS-chem', 'chemical INDUSTRY']) {
      const result = await request(app)
        .get('/api/mobile/inspections')
        .set('Authorization', `Bearer ${officerToken}`)
        .query({ page: 1, limit: 1, status: 'SUBMITTED', search })
        .expect(200);
      expect(result.body.data).toMatchObject({
        total: 1,
        items: [{ id: inspection.id }],
      });
    }
    const noMatch = await request(app)
      .get('/api/mobile/inspections')
      .set('Authorization', `Bearer ${officerToken}`)
      .query({ status: 'SUBMITTED', search: 'EXPRESS%' })
      .expect(200);
    expect(noMatch.body.data).toMatchObject({ total: 0, items: [] });
    expect(inspectionList.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: inspection.id,
          industry: expect.objectContaining({
            sector: 'Chemical',
            address: 'Test District, Test State',
            operational_status: 'Operational',
          }),
        }),
      ]),
    );
    await request(app)
      .get('/api/reports/inspection-summary')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const report = await request(app)
      .get('/api/reports/industries')
      .set('Authorization', `Bearer ${accessToken}`)
      .query({ type: 'state', value: String(stateId) })
      .expect(200);
    expect(report.body.count).toBe(1);
    const renamed = 'EXPRESS-chemical-RENAMED';
    await updateAndFetch(
      db.models.industry,
      { unitCode: renamed },
      {
        where: {
          unitCode: 'EXPRESS-chemical',
        },
        transaction: db.transaction,
      },
    );
    expect(
      (
        await plain(
          db.models.fieldInspection.findOne({
            where: {
              id: inspection.id,
            },
            transaction: db.transaction,
          }),
        )
      )?.unitCode,
    ).toBe(renamed);
  });
});
