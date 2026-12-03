const config = require('../config');
const BASE_KEY = 'nutribase:base-url';

function normalizeBaseUrl(value) {
  const base = String(value || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?(?:\/[a-z0-9_~.-]+)*$/i.test(base)) {
    throw new Error('请输入完整的 HTTP(S) 服务地址，例如 http://192.168.1.10:8001');
  }
  return base.replace(/\/(docs|openapi\.json|reports|analyze|health)$/i, '');
}
function getBaseUrl() { return wx.getStorageSync(BASE_KEY) || config.apiBaseUrl; }
function setBaseUrl(value) {
  const base = normalizeBaseUrl(value);
  wx.setStorageSync(BASE_KEY, base);
  return base;
}
const messages = {
  'Image file is empty': '图片为空，请重新选择。',
  'Image exceeds the 10 MiB limit': '图片超过 10 MB，请压缩后重试。',
  'Only valid JPG and PNG images are accepted': '请选择 JPG 或 PNG 图片。',
  'Image file is damaged or invalid': '图片已损坏，请重新选择。',
  'Image exceeds the 25 megapixel limit': '图片分辨率过高，请压缩后重试。',
  'DEEPSEEK_API_KEY is not configured': '分析服务尚未配置密钥，请在后端 .env 中配置。',
  'DeepSeek API rejected the request': '分析服务拒绝了请求，请检查模型配置、密钥或余额。',
  'DeepSeek API is unavailable': '暂时无法连接分析服务，请稍后再试。',
  'Nutrition analysis timed out. Please try again': '分析超时，请稍后重新提交。',
  'Report could not be saved': '报告保存失败，请检查后端存储空间。',
  'Reports could not be read': '记录读取失败，请检查后端 records.json。',
  'Report not found': '这份记录不存在或已被移除。',
};
function parseResponse(response) {
  let data = response.data;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch (_) { throw new Error('服务返回了无法识别的内容，请检查后端地址。'); }
  }
  if (response.statusCode < 200 || response.statusCode >= 300) {
    const detail = data && data.detail;
    if (Array.isArray(detail)) throw new Error('提交内容不符合要求，请检查图片、克重和备注。');
    throw new Error(messages[detail] || (response.statusCode === 502 ? '分析结果不完整，请重新提交。' : `请求失败（${response.statusCode}）：${detail || '请稍后重试'}`));
  }
  return data;
}
function networkError(error) {
  const message = (error && error.errMsg) || '';
  if (/timeout/i.test(message)) return new Error('请求超时，可先到记录页确认是否已生成报告，再重试。');
  if (/domain|url not in/i.test(message)) return new Error('请在微信后台配置合法域名；本地调试可关闭开发者工具的域名校验。');
  return new Error('无法连接服务，请检查设置中的地址，以及手机与电脑的网络。');
}
function request(path, baseUrl) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: (baseUrl || getBaseUrl()) + path, timeout: config.requestTimeout,
      header: { Accept: 'application/json' },
      success(response) { try { resolve(parseResponse(response)); } catch (error) { reject(error); } },
      fail(error) { reject(networkError(error)); },
    });
  });
}
function analyze(filePath, weight, mealType, note) {
  const baseUrl = getBaseUrl();
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: baseUrl + '/analyze', filePath, name: 'file', timeout: config.requestTimeout,
      formData: { weight_g: String(weight), meal_type: mealType, note },
      success(response) {
        try {
          const report = parseResponse(response);
          if (!report || !report.id || !Array.isArray(report.foods) || !report.total) throw new Error('报告格式异常，请检查后端版本。');
          resolve({ report, baseUrl });
        } catch (error) { reject(error); }
      },
      fail(error) { reject(networkError(error)); },
    });
  });
}
function imageUrl(report, baseUrl) {
  return report && report.source ? (baseUrl || getBaseUrl()) + '/reports/' + encodeURIComponent(report.id) + '/image' : '';
}
function cacheReports(reports, baseUrl) {
  const latest = reports.slice().sort((left, right) => String(right.created_at || '').localeCompare(String(left.created_at || ''))).slice(0, 100);
  try { wx.setStorageSync('nutribase:reports:' + (baseUrl || getBaseUrl()), latest); } catch (_) { /* Cache failure must not fail a successful upload. */ }
}
function cachedReports(baseUrl) {
  const reports = wx.getStorageSync('nutribase:reports:' + (baseUrl || getBaseUrl()));
  return Array.isArray(reports) ? reports : [];
}
function rememberReport(report, baseUrl) {
  cacheReports([report].concat(cachedReports(baseUrl).filter(item => item.id !== report.id)), baseUrl);
}
module.exports = { getBaseUrl, setBaseUrl, normalizeBaseUrl, request, analyze, imageUrl, cacheReports, cachedReports, rememberReport };
