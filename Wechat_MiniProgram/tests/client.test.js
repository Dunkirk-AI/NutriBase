const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..', 'miniprogram');
let storage;
let wxMock;
beforeEach(() => {
  storage = new Map();
  wxMock = {
    getStorageSync(key) { return storage.get(key); },
    setStorageSync(key, value) { storage.set(key, value); },
  };
  global.wx = wxMock;
});
const api = require('../miniprogram/utils/api');
const { presentReport, todaySummary } = require('../miniprogram/utils/report');
const example = require('../miniprogram/data/example');

function page(name) {
  let definition;
  global.Page = value => { definition = value; };
  const file = path.join(root, 'pages', name, 'index.js');
  delete require.cache[require.resolve(file)];
  require(file);
  const instance = Object.assign({}, definition, { data: JSON.parse(JSON.stringify(definition.data)), setData(data) { Object.assign(this.data, data); } });
  return instance;
}

test('base URLs are normalized and invalid destinations are rejected', () => {
  assert.equal(api.normalizeBaseUrl(' http://192.168.1.10:8001/docs/ '), 'http://192.168.1.10:8001');
  assert.equal(api.normalizeBaseUrl('https://api.example.com/api/v1/'), 'https://api.example.com/api/v1');
  for (const value of ['', 'ftp://host', 'https://user:password@host', 'https://host?q=x', 'javascript:bad']) assert.throws(() => api.normalizeBaseUrl(value));
});

test('upload uses native multipart file plus weight, meal type and note', async () => {
  wxMock.uploadFile = options => {
    assert.equal(options.name, 'file');
    assert.equal(options.filePath, '/tmp/meal.png');
    assert.deepEqual(options.formData, { weight_g: '350', meal_type: 'dinner', note: '晚餐' });
    assert.equal(options.timeout, 90000);
    assert.equal(options.header, undefined); // wx creates the multipart boundary itself.
    options.success({ statusCode: 200, data: JSON.stringify(example) });
  };
  const result = await api.analyze('/tmp/meal.png', 350, 'dinner', '晚餐');
  assert.deepEqual(result.report, example);
  assert.equal(result.baseUrl, api.getBaseUrl());
});

test('upload rejects provider failures, malformed JSON and network timeouts', async () => {
  wxMock.uploadFile = options => options.success({ statusCode: 503, data: JSON.stringify({ detail: 'DEEPSEEK_API_KEY is not configured' }) });
  await assert.rejects(api.analyze('/tmp/meal', 1, 'lunch', ''), /密钥/);
  wxMock.uploadFile = options => options.success({ statusCode: 200, data: '<html>bad gateway</html>' });
  await assert.rejects(api.analyze('/tmp/meal', 1, 'lunch', ''), /无法识别/);
  wxMock.uploadFile = options => options.fail({ errMsg: 'uploadFile:fail timeout' });
  await assert.rejects(api.analyze('/tmp/meal', 1, 'lunch', ''), /超时/);
});

test('caches are separated by backend, deduplicated and capped', () => {
  api.setBaseUrl('http://localhost:8001');
  api.rememberReport(example);
  api.rememberReport(example);
  assert.equal(api.cachedReports().length, 1);
  api.setBaseUrl('https://other.example.com');
  assert.deepEqual(api.cachedReports(), []);
  api.cacheReports(Array.from({ length: 120 }, (_, index) => ({ id: String(index) })));
  assert.equal(api.cachedReports().length, 100);
  assert.equal(api.cachedReports('http://localhost:8001').length, 1);
  api.cacheReports([{ id: 'old', created_at: '2026-01-01' }, { id: 'new', created_at: '2026-11-05' }]);
  assert.equal(api.cachedReports()[0].id, 'new');
});

test('cache quota exhaustion does not turn a completed upload into failure', () => {
  wxMock.setStorageSync = () => { throw new Error('quota'); };
  assert.doesNotThrow(() => api.rememberReport(example));
});

test('report formatting covers legacy reports and does not trust source image hosts', () => {
  assert.equal(presentReport(example).image, '');
  const report = presentReport(Object.assign({}, example, { source: { image_url: 'https://untrusted.example.com/image' } }));
  assert.ok(report.image.startsWith('http://127.0.0.1:8001/reports/'));
  assert.equal(report.macros[0].value, 48.8);
  assert.equal(Math.round(report.macros.reduce((sum, macro) => sum + macro.percent, 0)), 100);
  assert.equal(report.foods.reduce((sum, food) => sum + food.percent, 0), 100);
  assert.equal(todaySummary([Object.assign({}, example, { created_at: new Date().toISOString() })]).count, 1);
});

test('analysis page rejects empty images and invalid gram weights before uploading', async () => {
  const instance = page('index');
  let calls = 0;
  wxMock.uploadFile = () => { calls++; };
  await instance.submit();
  assert.match(instance.data.error, /照片/);
  instance.data.photo = '/tmp/meal.png';
  for (const weight of ['', '0', '-1', 'abc', 'Infinity']) {
    instance.data.weight = weight;
    await instance.submit();
    assert.match(instance.data.error, /克重/);
  }
  assert.equal(calls, 0);
});

test('successful analysis persists report and opens detail, failure keeps draft', async () => {
  const instance = page('index');
  Object.assign(instance.data, { photo: '/tmp/meal.png', weight: '350', note: '午餐' });
  let navigation;
  wxMock.navigateTo = options => { navigation = options.url; };
  wxMock.uploadFile = options => options.success({ statusCode: 200, data: JSON.stringify(example) });
  await instance.submit();
  assert.ok(navigation.includes('pages/detail/index?id=example_balanced_bowl'));
  assert.equal(api.cachedReports()[0].id, example.id);
  assert.equal(instance.data.photo, '');
  Object.assign(instance.data, { photo: '/tmp/new.png', weight: '250' });
  wxMock.uploadFile = options => options.fail({ errMsg: 'offline' });
  await instance.submit();
  assert.equal(instance.data.photo, '/tmp/new.png');
  assert.equal(instance.data.weight, '250');
  assert.equal(instance.data.loading, false);
});

test('record search combines food, note and meal filters', () => {
  const instance = page('records');
  instance.setReports([example, Object.assign({}, example, { id: 'second', meal_type: 'dinner', note: '运动后' })]);
  instance.data.query = '运动';
  instance.applyFilter();
  assert.equal(instance.data.filtered[0].id, 'second');
  instance.data.filter = 'lunch';
  instance.applyFilter();
  assert.deepEqual(instance.data.filtered, []);
});

test('unreachable backend does not replace saved settings without explicit save', async () => {
  const instance = page('settings');
  instance.data.baseUrl = 'https://unreachable.example.com';
  wxMock.request = options => options.fail({ errMsg: 'offline' });
  await instance.save();
  assert.equal(api.getBaseUrl(), 'http://127.0.0.1:8001');
  assert.ok(instance.data.error);
  assert.equal(instance.data.testing, false);
  instance.saveWithoutTest();
  assert.equal(api.getBaseUrl(), 'https://unreachable.example.com');
});
