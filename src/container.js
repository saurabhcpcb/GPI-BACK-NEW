const { ConfigService } = require('./config/config.service');
const { AppService } = require('./app.service');
const { AppLoggerService } = require('./services/logger.service');
const { DatabaseService } = require('./services/database.service');
const { RedisService } = require('./services/redis.service');
const { TokenService } = require('./services/token.service');
const { EmailService } = require('./services/email.service');
const { SmsService } = require('./services/sms.service');
const { UserService } = require('./services/user.service');
const { IndustryAccessService } = require('./services/industry-access.service');
const { AuthService } = require('./modules/auth/services/auth.service');
const {
  CaptchaService,
} = require('./modules/captcha/services/captcha.service');
const {
  IndustryService,
} = require('./modules/industry/services/industry.service');
const {
  InstituteService,
} = require('./modules/institute/services/institute.service');
const {
  MasterDataService,
} = require('./modules/master-data/services/master-data.service');
const { SectorService } = require('./modules/sector/services/sector.service');
const { SpcbService } = require('./modules/spcb/services/spcb.service');
const { ReportsService } = require('./modules/reports/reports.service');
const {
  InspectionService,
} = require('./modules/inspections/inspection.service');
function createServices(config = new ConfigService(), overrides = {}) {
  const logger = overrides.logger ?? new AppLoggerService();
  const db = overrides.db ?? new DatabaseService(logger);
  const redis = overrides.redis ?? new RedisService(config, logger);
  const email = overrides.email ?? new EmailService(config, logger);
  const sms = overrides.sms ?? new SmsService(config, logger);
  const tokens = new TokenService();
  const user = new UserService(db, logger, email);
  const access = new IndustryAccessService(db);
  const captcha = new CaptchaService(redis, config, logger);
  return {
    config,
    logger,
    db,
    redis,
    email,
    sms,
    tokens,
    user,
    access,
    captcha,
    app: new AppService(),
    auth: new AuthService(user, captcha, redis, sms, tokens, config, logger),
    industry: new IndustryService(db, logger, access),
    institute: new InstituteService(db, logger),
    masterData: new MasterDataService(db, logger),
    sector: new SectorService(db, logger),
    spcb: new SpcbService(db, logger),
    reports: new ReportsService(db, access),
    inspection: new InspectionService(db, access),
  };
}
module.exports = { createServices };
