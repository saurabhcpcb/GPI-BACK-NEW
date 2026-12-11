const winston = require('winston');
require('winston-daily-rotate-file');
const path = require('path');

class AppLoggerService {
  logger;
  constructor() {
    const logDir = path.join(process.cwd(), 'logs');
    // Transport for all logs on a daily rotated file basis
    const dailyAppRotateFileTransport = new winston.transports.DailyRotateFile({
      dirname: logDir,
      filename: 'app-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '30d',
    });
    // Transport for error-level logs on a daily rotated file basis
    const dailyErrorRotateFileTransport =
      new winston.transports.DailyRotateFile({
        level: 'error',
        dirname: logDir,
        filename: 'error-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize: '20m',
        maxFiles: '30d',
      });
    const customFormat = winston.format.printf(
      ({ timestamp, level, message, context, trace }) => {
        const contextStr = context ? `[${context}] ` : '';
        const traceStr = trace ? `\nStack Trace: ${trace}` : '';
        return `${timestamp} [${level.toUpperCase()}] ${contextStr}${message}${traceStr}`;
      },
    );
    this.logger = winston.createLogger({
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
        customFormat,
      ),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize({ all: true }),
            winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
            customFormat,
          ),
        }),
        dailyAppRotateFileTransport,
        dailyErrorRotateFileTransport,
      ],
    });
  }
  log(message, context) {
    this.logger.info(message, { context });
  }
  error(message, trace, context) {
    this.logger.error(message, { trace, context });
  }
  warn(message, context) {
    this.logger.warn(message, { context });
  }
  debug(message, context) {
    this.logger.debug(message, { context });
  }
  verbose(message, context) {
    this.logger.verbose(message, { context });
  }
  close() {
    this.logger.close();
  }
}

module.exports = { AppLoggerService };
