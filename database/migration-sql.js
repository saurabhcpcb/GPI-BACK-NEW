// Execute historical MySQL DDL one statement at a time without enabling multi-statements.
function splitSql(sql) {
  const result = [];
  let part = '',
    quote = null,
    line = false,
    block = false;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i],
      next = sql[i + 1];
    if (line) {
      if (c === '\n') {
        line = false;
        part += '\n';
      }
      continue;
    }
    if (block) {
      if (c === '*' && next === '/') {
        block = false;
        i++;
        part += ' ';
      }
      continue;
    }
    if (quote) {
      part += c;
      if (c === '\\') {
        part += sql[++i] || '';
        continue;
      }
      if (c === quote) {
        if (next === quote) part += sql[++i];
        else quote = null;
      }
      continue;
    }
    if (c === '-' && next === '-' && /\s/.test(sql[i + 2] || ' ')) {
      line = true;
      i++;
      continue;
    }
    if (c === '#') {
      line = true;
      continue;
    }
    if (c === '/' && next === '*') {
      block = true;
      i++;
      continue;
    }
    if (['"', "'", '`'].includes(c)) quote = c;
    if (c === ';') {
      if (part.trim()) result.push(part.trim());
      part = '';
    } else part += c;
  }
  if (quote || block) throw new Error('Unterminated SQL string or comment');
  if (part.trim()) result.push(part.trim());
  return result;
}
async function runSql(sequelize, sql) {
  for (const statement of splitSql(sql)) await sequelize.query(statement);
}
module.exports = { splitSql, runSql };
