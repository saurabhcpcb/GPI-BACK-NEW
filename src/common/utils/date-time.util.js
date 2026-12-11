const isoDateTime =
  /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?:[T ]((?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d)(\.\d+)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/;
const timeOnly = /^((?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d)(?:\.\d+)?$/;

function formatApiDateTime(value) {
  if (typeof value !== 'string') return value;

  const time = timeOnly.exec(value);
  if (time) return time[1];

  const match = isoDateTime.exec(value);
  if (!match) return value;

  const [, year, month, day, clock, fraction = '', zone] = match;
  const date = `${year}-${month}-${day}`;
  const calendarDate = new Date(`${date}T00:00:00Z`);
  if (
    Number.isNaN(calendarDate.getTime()) ||
    calendarDate.toISOString().slice(0, 10) !== date
  )
    return value;

  if (zone && zone !== 'Z') {
    const utc = new Date(`${date}T${clock}${fraction}${zone}`);
    if (Number.isNaN(utc.getTime())) return value;
    return formatApiDateTime(utc.toISOString());
  }

  const formattedDate = `${day}-${month}-${year}`;
  return clock ? `${formattedDate} ${clock}` : formattedDate;
}

function normalizeApiDateTime(value) {
  if (typeof value !== 'string') return value;
  const match =
    /^(\d{2})-(\d{2})-(\d{4})(?: ((?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d))?$/.exec(
      value,
    );
  if (!match) return value;
  const [, day, month, year, clock] = match;
  const date = `${year}-${month}-${day}`;
  return clock ? `${date}T${clock}Z` : date;
}

module.exports = { formatApiDateTime, normalizeApiDateTime };
