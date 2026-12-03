const api = require('../../utils/api');
const { presentReport, todaySummary } = require('../../utils/report');
Page({
  data: { reports: [], filtered: [], query: '', filter: 'all', loading: false, error: '', cached: false, count: 0, today: 0, imageErrors: {}, filters: [{ value: 'all', label: '全部' }, { value: 'breakfast', label: '早餐' }, { value: 'lunch', label: '午餐' }, { value: 'dinner', label: '晚餐' }, { value: 'snack', label: '加餐' }] },
  onShow() {
    this.setReports(api.cachedReports());
    this.load();
  },
  async onPullDownRefresh() { await this.load(); wx.stopPullDownRefresh(); },
  setReports(reports) {
    const sorted = reports.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    this.setData({ reports: sorted.map(item => presentReport(item)), count: reports.length, today: todaySummary(reports).count });
    this.applyFilter();
  },
  async load() {
    const sequence = (this._sequence || 0) + 1;
    this._sequence = sequence;
    const base = api.getBaseUrl();
    this.setData({ loading: true, error: '', cached: false });
    try {
      const reports = await api.request('/reports', base);
      if (this._sequence !== sequence || base !== api.getBaseUrl()) return;
      if (!Array.isArray(reports)) throw new Error('记录格式异常，请检查后端。');
      api.cacheReports(reports, base);
      this.setReports(reports);
    } catch (error) {
      if (this._sequence === sequence && base === api.getBaseUrl()) this.setData({ error: error.message, cached: this.data.reports.length > 0 });
    } finally { if (this._sequence === sequence) this.setData({ loading: false }); }
  },
  onSearch(event) { this.setData({ query: event.detail.value }); this.applyFilter(); },
  selectFilter(event) { this.setData({ filter: event.currentTarget.dataset.value }); this.applyFilter(); },
  applyFilter() {
    const query = this.data.query.trim().toLowerCase();
    this.setData({ filtered: this.data.reports.filter(item => (this.data.filter === 'all' || item.meal_type === this.data.filter) && `${item.title} ${item.note || ''} ${item.dateLabel}`.toLowerCase().includes(query)) });
  },
  imageError(event) { this.setData({ ['imageErrors.' + event.currentTarget.dataset.id]: true }); },
  openReport(event) { wx.navigateTo({ url: '/pages/detail/index?id=' + encodeURIComponent(event.currentTarget.dataset.id) }); },
  goAnalyze() { wx.switchTab({ url: '/pages/index/index' }); },
  goSettings() { wx.switchTab({ url: '/pages/settings/index' }); },
});
