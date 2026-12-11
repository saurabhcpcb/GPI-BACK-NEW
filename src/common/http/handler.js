const { BadRequestException } = require('../errors');
const { keysToSnakeCase } = require('../utils/case.util');
const { FileResponse } = require('./file-response');
const { StreamResponse } = require('./stream-response');

function handler(status, action) {
  return async (req, res, next) => {
    try {
      const result = await action(req, res);
      if (result instanceof FileResponse) {
        const headers = {
          'Content-Type': result.options.type,
          'Content-Disposition': result.options.disposition,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
        };
        const range = req.headers.range;
        const match =
          typeof range === 'string' && range.match(/^bytes=(\d*)-(\d*)$/);
        if (match) {
          const size = result.buffer.length;
          let start = match[1] ? Number(match[1]) : null;
          let end = match[2] ? Number(match[2]) : null;
          if (start === null && end !== null) {
            const suffixLength = end;
            start = Math.max(size - suffixLength, 0);
            end = size - 1;
          } else if (start !== null && end === null) {
            end = size - 1;
          }
          if (
            start === null ||
            end === null ||
            !Number.isSafeInteger(start) ||
            !Number.isSafeInteger(end) ||
            start < 0 ||
            end < start ||
            start >= size
          ) {
            res
              .status(416)
              .set({
                ...headers,
                'Content-Range': `bytes */${size}`,
                'Content-Length': '0',
              })
              .end();
            return;
          }
          end = Math.min(end, size - 1);
          const chunk = result.buffer.subarray(start, end + 1);
          res
            .status(206)
            .set({
              ...headers,
              'Content-Range': `bytes ${start}-${end}/${size}`,
              'Content-Length': String(chunk.length),
            })
            .send(chunk);
          return;
        }
        res
          .status(status)
          .set({ ...headers, 'Content-Length': String(result.buffer.length) })
          .send(result.buffer);
        return;
      }
      if (result instanceof StreamResponse) {
        res
          .status(status)
          .set({
            'Content-Type': result.options.type,
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff',
          });
        result.stream.on('error', (error) => res.destroy(error));
        result.stream.pipe(res);
        return;
      }
      if (result && typeof result === 'object' && 'data' in result) {
        res
          .status(status)
          .send({ ...result, data: keysToSnakeCase(result.data) });
        return;
      }
      res.status(status).send(keysToSnakeCase(result));
    } catch (error) {
      next(error);
    }
  };
}
function integerParam(req, name) {
  const value = req.params[name];
  if (
    typeof value !== 'string' ||
    !/^-?\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value))
  ) {
    throw new BadRequestException(
      'Validation failed (numeric string is expected)',
    );
  }
  return Number(value);
}
function stringParam(req, name) {
  const value = req.params[name];
  if (typeof value !== 'string')
    throw new BadRequestException(`Invalid ${name}`);
  return value;
}
function queryValue(req, name) {
  const value = req.query[name];
  if (value !== undefined && typeof value !== 'string')
    throw new BadRequestException(`Invalid ${name}`);
  return value;
}

module.exports = { handler, integerParam, stringParam, queryValue };
