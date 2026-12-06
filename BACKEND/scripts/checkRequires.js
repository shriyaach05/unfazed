// Run from BACKEND before pushing:  node scripts/checkRequires.js
// Checks every local require() against the files Git tracks (exact capitalization, like Render's Linux).
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const tracked = new Set(
  execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
);

const problems = [];
for (const file of tracked) {
  if (!file.endsWith('.js')) continue;
  const code = fs.readFileSync(path.join(root, file), 'utf8');
  for (const m of code.matchAll(/require\(['"](\.{1,2}\/[^'"]+)['"]\)/g)) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1]));
    const options = [target, `${target}.js`, `${target}/index.js`];
    if (!options.some((o) => tracked.has(o))) problems.push(`${file}  ->  ${m[1]}`);
  }
}

console.log(
  problems.length
    ? 'Not found in Git (missing file or wrong capitalization):\n' + problems.join('\n')
    : 'Every local require matches a tracked file'
);
process.exit(problems.length ? 1 : 0);