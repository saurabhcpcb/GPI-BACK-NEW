const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

let checked = 0;
function check(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      check(file);
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.cjs')) {
      const result = spawnSync(process.execPath, ['--check', file], {
        stdio: 'inherit',
      });
      if (result.status !== 0) process.exit(result.status ?? 1);
      checked++;
    }
  }
}

for (const directory of ['src', 'test', 'database', 'scripts'])
  check(directory);
console.log(`Checked ${checked} JavaScript files.`);
