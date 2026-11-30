const pkg = require('./package.json');
const fs = require('fs');
const path = require('path');
const missing = [];
for (const name of Object.keys({...pkg.dependencies, ...pkg.devDependencies})) {
  const p = path.join('node_modules', name);
  if (!fs.existsSync(p)) missing.push(name);
}
console.log(JSON.stringify({ missing, missingCount: missing.length }, null, 2));
