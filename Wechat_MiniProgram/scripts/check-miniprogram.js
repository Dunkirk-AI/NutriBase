/* Run with node scripts/check-miniprogram.js. No npm installation required. */
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..', 'miniprogram');
const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const walk = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(item => item.isDirectory() ? walk(path.join(directory, item.name)) : [path.join(directory, item.name)]);
let count = 0;
for (const file of walk(root)) {
  if (file.endsWith('.json')) JSON.parse(fs.readFileSync(file, 'utf8'));
  if (file.endsWith('.js')) {
    const result = cp.spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    count++;
  }
}
for (const page of app.pages) {
  for (const extension of ['js', 'json', 'wxml', 'wxss']) assert.ok(fs.existsSync(path.join(root, page + '.' + extension)), page + '.' + extension);
  const config = JSON.parse(fs.readFileSync(path.join(root, page + '.json'), 'utf8'));
  for (const component of Object.values(config.usingComponents || {})) {
    for (const extension of ['js', 'json', 'wxml', 'wxss']) assert.ok(fs.existsSync(path.join(root, component.replace(/^\//, '') + '.' + extension)), component);
  }
}
for (const item of app.tabBar.list) {
  assert.ok(app.pages.includes(item.pagePath));
  for (const key of ['iconPath', 'selectedIconPath']) assert.ok(fs.statSync(path.join(root, item[key])).size > 0);
}
assert.ok(fs.existsSync(path.join(root, 'images/tray.jpg')));
console.log(`Validated ${app.pages.length} native pages, component references, 8 tab icons and ${count} JavaScript files.`);

const compilerDirectory = process.env.WECHAT_COMPILER_DIR || 'D:/wechat_devtools/微信web开发者工具/resources/app.asar.unpacked/node_modules/wcc-exec';
for (const [compiler, suffix] of [['wcc.exe', '.wxml'], ['wcsc.exe', '.wxss']]) {
  const executable = path.join(compilerDirectory, compiler);
  if (!fs.existsSync(executable)) { console.log(`Skipped ${compiler}: set WECHAT_COMPILER_DIR to the installed WeChat compiler directory.`); continue; }
  const files = walk(root).filter(file => file.endsWith(suffix)).map(file => path.relative(root, file).replace(/\\/g, '/'));
  const result = cp.spawnSync(executable, files, { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  assert.equal(result.status, 0, `${compiler} failed: ${result.stderr}\n${result.stdout.slice(0, 1000)}`);
  console.log(`${compiler}: compiled ${files.length} ${suffix} files successfully.`);
}
