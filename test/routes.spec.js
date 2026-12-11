const request = require('supertest');
const { createApp } = require('../src/app');
const { ConfigService } = require('../src/config/config.service');
const { TokenService } = require('../src/services/token.service');
const manifest = require('../api-examples/route-manifest.json');

const record = { id: 1, unitCode: 'TEST-1', fName: 'Test', version: 1 };
const png = Buffer.from('89504e470d0a1a0a', 'hex');
const config = new ConfigService({ JWT_SECRET: 'route-test-access-secret' });
const tokens = new TokenService();
const token = tokens.sign(
  { sub: 1, email: 'test@example.com' },
  { secret: config.get('JWT_SECRET'), expiresIn: '5m' },
);
function fixture() {
  const crud = () => ({
    create: jest.fn().mockResolvedValue(record),
    findAll: jest.fn().mockResolvedValue([record]),
    findOne: jest.fn().mockResolvedValue(record),
    findById: jest.fn().mockResolvedValue(record),
    update: jest.fn().mockResolvedValue(record),
    toggleStatus: jest.fn().mockResolvedValue(record),
    remove: jest.fn().mockResolvedValue(record),
  });
  const services = {
    config,
    tokens,
    logger: { log: jest.fn(), error: jest.fn(), warn: jest.fn() },
    db: {
      models: {
        user: {
          findOne: jest.fn().mockResolvedValue({
            id: 1,
            email: 'test@example.com',
            mobile: '9876543210',
            fName: 'Test',
            lName: null,
            userRoleId: 1,
            status: true,
            userRole: { roleName: 'Admin' },
          }),
        },
      },
    },
    redis: {
      get: jest.fn().mockResolvedValue(null),
      consumeRateLimit: jest.fn().mockResolvedValue(0),
    },
    app: { getHello: () => "GPI New Portal API's Here!" },
    auth: {
      login: jest.fn().mockResolvedValue({ otpRequired: true }),
      verifyOtp: jest.fn().mockResolvedValue({ accessToken: token }),
      resendOtp: jest.fn().mockResolvedValue({ otpRequired: true }),
      refreshTokens: jest.fn().mockResolvedValue({ accessToken: token }),
      logout: jest
        .fn()
        .mockResolvedValue({ message: 'Logged out successfully' }),
    },
    captcha: {
      generateCaptcha: jest.fn().mockResolvedValue({
        captchaId: 'test',
        captcha: 'ABCdef',
        data: 'data:image/svg+xml;base64,PHN2Zy8+',
      }),
    },
    user: crud(),
    industry: crud(),
    institute: crud(),
    sector: crud(),
    spcb: crud(),
    access: { requireManager: jest.fn().mockResolvedValue({}) },
    masterData: Object.fromEntries(
      [
        'getStates',
        'getUserRoles',
        'getDistricts',
        'getTributaries',
        'getOperationalStatuses',
        'getInspectionLookup',
      ].map((method) => [method, jest.fn().mockResolvedValue([record])]),
    ),
    reports: {
      inspectionIndustries: jest
        .fn()
        .mockResolvedValue({ data: [record], count: 1 }),
      inspectionCounts: jest.fn().mockResolvedValue({
        totalAllottedIndustries: 3,
        inspectedIndustries: 2,
        completedIndustries: 1,
        inspectionPending: 2,
        finalReportPending: 1,
      }),
      inspectionSummary: jest.fn().mockResolvedValue(record),
      industries: jest.fn().mockResolvedValue({ data: [record], count: 1 }),
    },
    inspection: {
      assigned: jest.fn().mockResolvedValue([record]),
      create: jest.fn().mockResolvedValue(record),
      list: jest.fn().mockResolvedValue({ data: [record], count: 1 }),
      get: jest.fn().mockResolvedValue(record),
      update: jest.fn().mockResolvedValue(record),
      submit: jest.fn().mockResolvedValue(record),
      upload: jest.fn().mockResolvedValue(record),
      photo: jest
        .fn()
        .mockResolvedValue({ buffer: png, mimeType: 'image/png' }),
    },
  };
  return { services, app: createApp(services) };
}
function bodyFor(method, path) {
  if (path === '/api/auth/login')
    return {
      email: 'test@example.com',
      password: 'secret123',
      captchaId: 'test',
      captchaCode: 'ABCdef',
    };
  if (path === '/api/auth/verify-otp')
    return { email: 'test@example.com', otp: '123456' };
  if (path === '/api/auth/resend-otp') return { email: 'test@example.com' };
  if (['/api/auth/refresh', '/api/auth/logout'].includes(path))
    return { refreshToken: 'refresh-token' };
  if (path.endsWith('/status')) return { status: false };
  if (path.startsWith('/api/mobile/inspections'))
    return method === 'POST' && path === '/api/mobile/inspections'
      ? { unit_code: 'TEST-1' }
      : { version: 1 };
  if (path.startsWith('/api/users'))
    return {
      fName: 'Test',
      lName: 'Officer',
      designation: 'Inspector',
      email: 'test@example.com',
      mobile: '9876543210',
      userRoleId: 1,
      password: 'secret123',
      confirmPassword: 'secret123',
      address: 'Test address',
      state: 'Test state',
      district: 'Test district',
      pincode: '123456',
      status: true,
    };
  if (path.startsWith('/api/industries'))
    return {
      name: 'Test industry',
      unitCode: 'TEST-1',
      state: 'Test state',
      district: 'Test district',
      regionalOffice: 'RO Test',
      sectorId: 1,
      operationalStatus: 'Operational',
      tributary: 'Ganga',
      status: true,
    };
  if (path.startsWith('/api/institutes'))
    return {
      name: 'Test institute',
      email: 'test@example.com',
      address: 'Test address',
      state: 'Test state',
      district: 'Test district',
      pincode: '123456',
      status: true,
    };
  if (path.startsWith('/api/spcbs'))
    return {
      name: 'Test SPCB',
      email: 'test@example.com',
      address: 'Test address',
      state: 'Test state',
      contactNo: '9876543210',
      status: true,
    };
  if (path.startsWith('/api/sectors'))
    return { name: 'Chemical', status: true };
  return {};
}
describe('Existing route contract', () => {
  it.each([
    ['functional-status', 'functional_status'],
    ['etp-status', 'etp_status'],
    ['production-unit', 'production_unit'],
  ])('uses the correct master lookup for %s', async (path, category) => {
    const { app, services } = fixture();
    await request(app).get(`/api/master-data/${path}`).expect(200);
    expect(services.masterData.getInspectionLookup).toHaveBeenCalledWith(
      category,
    );
  });
  it.each(['inspection_pending', 'final_report_pending'])(
    'accepts %s and uses the signed-in user',
    async (status) => {
      const { app, services } = fixture();
      const path = '/api/reports/inspection-industries';
      const response = await request(app)
        .get(`${path}?status=${status}&page=2&limit=10`)
        .query({ search: '  Demo  ' })
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(response.body).toMatchObject({ count: 1, data: [{ id: 1 }] });
      expect(services.reports.inspectionIndustries).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ status, page: 2, limit: 10, search: 'Demo' }),
      );
      await request(app)
        .get(`${path}?status=pending`)
        .set('Authorization', `Bearer ${token}`)
        .expect(400);
    },
  );
  it('returns inspection counts for the authenticated user', async () => {
    const { app, services } = fixture();
    const response = await request(app)
      .get('/api/reports/inspection-counts?userId=999')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(services.reports.inspectionCounts).toHaveBeenCalledWith(1);
    expect(response.body.data).toEqual({
      total_allotted_industries: 3,
      inspected_industries: 2,
      completed_industries: 1,
      inspection_pending: 2,
      final_report_pending: 1,
    });
  });
  it.each(manifest)('$method $path keeps HTTP $status', async (route) => {
    const { app } = fixture();
    const path = route.path
      .replace(':sectorKey', 'chemical')
      .replace(':sectionKey', 'general_information_section')
      .replace(':recordType', 'analysis')
      .replace(/:[A-Za-z]+/g, '1');
    const agent = request(app);
    const call = agent[route.method.toLowerCase()](path).set(
      'Authorization',
      `Bearer ${token}`,
    );
    if (route.path === '/api/reports/industries')
      call.query({ type: 'state', value: '1' });
    if (route.path.endsWith('/photos') && route.method === 'POST')
      call.attach('photo', png, 'photo.png');
    else if (route.method !== 'GET')
      call.send(bodyFor(route.method, route.path));
    const response = await call;
    expect({
      path: route.path,
      status: response.status,
      body: response.body,
    }).toEqual(expect.objectContaining({ status: route.status }));
    if (route.path === '/api/')
      expect(response.text).toBe("GPI New Portal API's Here!");
  });
  it.each(manifest.filter((route) => route.authenticated))(
    'requires authentication for $method $path',
    async (route) => {
      const { app } = fixture();
      const path = route.path.replace(/:[A-Za-z]+/g, '1');
      const response = await request(app)[route.method.toLowerCase()](path);
      expect(response.status).toBe(401);
    },
  );
  it('keeps snake_case data and the camelCase response envelope', async () => {
    const { app, services } = fixture();
    services.user.findById.mockResolvedValue({
      ...record,
      createdAt: new Date('2026-11-25T10:03:40.900Z'),
      nested: [
        {
          dateOnly: '2026-11-25',
          timeOnly: '10:03:40.900',
          offsetDateTime: '2026-11-25T15:33:40+05:30',
          invalidDate: '2026-02-30',
        },
      ],
    });
    const response = await request(app)
      .get('/api/users/1')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(response.body).toMatchObject({
      statusCode: 200,
      data: {
        f_name: 'Test',
        unit_code: 'TEST-1',
        created_at: '25-11-2026 10:03:40',
        nested: [
          {
            date_only: '25-11-2026',
            time_only: '10:03:40',
            offset_date_time: '25-11-2026 10:03:40',
            invalid_date: '2026-02-30',
          },
        ],
      },
    });
    expect(response.body.data).not.toHaveProperty('fName');
  });
  it('normalizes inspection date filters and rejects invalid calendar dates', async () => {
    const { app, services } = fixture();
    await request(app)
      .get(
        '/api/mobile/inspections?page=1&limit=20&from=10-11-2026&to=12-11-2026&status=DRAFT',
      )
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(services.inspection.list).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        from: '2026-11-10',
        to: '2026-11-12',
        status: 'DRAFT',
      }),
    );
    await request(app)
      .get('/api/mobile/inspections?from=30-02-2026')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
  });
  it('preserves validation messages, rejects invalid IDs and catches malformed JSON', async () => {
    const { app } = fixture();
    const invalid = await request(app)
      .post('/api/auth/login')
      .send({})
      .expect(400);
    expect(invalid.body.message).toBe('Invalid login details');
    expect(invalid.body.errors).toHaveProperty('email');
    await request(app)
      .get('/api/users/not-an-id')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
    await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{')
      .expect(400);
  });
  it('preserves rate-limit Retry-After and fails closed when rate limiting is unavailable', async () => {
    const { app, services } = fixture();
    services.redis.consumeRateLimit.mockResolvedValueOnce(1500);
    const limited = await request(app)
      .post('/api/auth/login')
      .send({})
      .expect(429);
    expect(limited.headers['retry-after']).toBe('2');
    services.redis.consumeRateLimit.mockRejectedValueOnce(
      new Error('Redis unavailable'),
    );
    await request(app).post('/api/auth/login').send({}).expect(503);
  });
});
