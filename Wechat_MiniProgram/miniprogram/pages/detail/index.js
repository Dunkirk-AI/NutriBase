const api = require('../../utils/api');
const { presentReport } = require('../../utils/report');
Page({
  data: { report: null, rawReport: '', tab: 'report', loading: true, error: '', cached: false, imageError: false, jsonOpen: false },
  onLoad(options) {
    this._id = options.id || '';
    try { this._base = options.base ? api.normalizeBaseUrl(decodeURIComponent(options.base)) : api.getBaseUrl(); }
    catch (_) { this._base = api.getBaseUrl(); }
    const cached = api.cachedReports(this._base).find(item => item.id === this._id);
    if (cached) this.renderReport(cached);
    this.load();
  },
  renderReport(report) {
    this.setData({ report: presentReport(report, this._base), rawReport: JSON.stringify(report, null, 2), imageError: false });
  },
  async load() {
    this.setData({ loading: true, error: '', cached: false });
    try {
      const report = await api.request('/reports/' + encodeURIComponent(this._id), this._base);
      if (!report || !Array.isArray(report.foods) || !report.total) throw new Error('报告格式异常。');
      this.renderReport(report);
      api.rememberReport(report, this._base);
    } catch (error) { this.setData({ error: error.message, cached: Boolean(this.data.report) }); }
    finally { this.setData({ loading: false }); }
  },
  selectTab(event) { this.setData({ tab: event.currentTarget.dataset.tab }); },
  onImageError() { this.setData({ imageError: true }); },
  previewImage() { if (this.data.report.image && !this.data.imageError) wx.previewImage({ urls: [this.data.report.image] }); },
  toggleJson() { this.setData({ jsonOpen: !this.data.jsonOpen }); },
  copyJson() { wx.setClipboardData({ data: this.data.rawReport }); },
});
