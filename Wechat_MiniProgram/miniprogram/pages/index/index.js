const api = require('../../utils/api');
const { todaySummary, presentReport } = require('../../utils/report');
const config = require('../../config');

Page({
  data: {
    photo: '', weight: '', note: '', mealType: 'lunch', loading: false, error: '',
    connected: false, status: '连接中', serviceError: '', summary: { count: 0, calories: 0 }, latest: null,
    mealTypes: [{ value: 'breakfast', label: '早餐' }, { value: 'lunch', label: '午餐' }, { value: 'dinner', label: '晚餐' }, { value: 'snack', label: '加餐' }],
  },
  onLoad() {
    const hour = new Date().getHours();
    this.setData({ mealType: hour < 10 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 21 ? 'dinner' : 'snack' });
  },
  onShow() { this.refresh(); },
  async onPullDownRefresh() { await this.refresh(); wx.stopPullDownRefresh(); },
  updateSummary(reports) {
    const latest = reports.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
    this.setData({ summary: todaySummary(reports), latest: presentReport(latest) });
  },
  async refresh() {
    const base = api.getBaseUrl();
    this.updateSummary(api.cachedReports(base));
    this.setData({ status: '连接中', serviceError: '' });
    try {
      const health = await api.request('/health', base);
      if (api.getBaseUrl() !== base) return;
      if (health.status !== 'ok') throw new Error('服务状态异常');
      this.setData({ connected: true, status: health.analysis_ready ? '服务已连接' : '待配置密钥' });
      if (!health.analysis_ready) this.setData({ serviceError: '服务已连接，但尚未配置分析密钥。请在后端 .env 中设置 DEEPSEEK_API_KEY。' });
      const reports = await api.request('/reports', base);
      if (api.getBaseUrl() !== base) return;
      if (!Array.isArray(reports)) throw new Error('记录格式异常');
      api.cacheReports(reports, base);
      this.updateSummary(reports);
    } catch (_) {
      if (api.getBaseUrl() === base) this.setData({ connected: false, status: '服务未连接' });
    }
  },
  choosePhoto(event) {
    if (this.data.loading) return;
    const sourceType = event.currentTarget.dataset.source === 'camera' ? ['camera'] : ['album'];
    wx.chooseMedia({
      count: 1, mediaType: ['image'], sourceType, sizeType: ['compressed'],
      success: result => {
        const file = result.tempFiles[0];
        if (!file || file.size > config.maxImageBytes) {
          this.setData({ error: '请选择不超过 10 MB 的图片。' });
          return;
        }
        this.setData({ photo: file.tempFilePath, error: '' });
      },
      fail: error => {
        if (/cancel/i.test(error.errMsg || '')) return;
        this.setData({ error: '无法读取图片，请检查微信的相机或相册权限。' });
      },
    });
  },
  previewPhoto() { if (this.data.photo) wx.previewImage({ urls: [this.data.photo] }); },
  removePhoto() { if (!this.data.loading) this.setData({ photo: '' }); },
  onWeight(event) { this.setData({ weight: event.detail.value, error: '' }); },
  onNote(event) { this.setData({ note: event.detail.value }); },
  selectMeal(event) { if (!this.data.loading) this.setData({ mealType: event.currentTarget.dataset.value }); },
  goSettings() { wx.switchTab({ url: '/pages/settings/index' }); },
  goRecords() { wx.switchTab({ url: '/pages/records/index' }); },
  goLatest() {
    if (this.data.latest) wx.navigateTo({ url: '/pages/detail/index?id=' + encodeURIComponent(this.data.latest.id) });
  },
  async submit() {
    if (this.data.loading) return;
    if (!this.data.photo) { this.setData({ error: '先添加一张餐食照片吧。' }); return; }
    const weight = Number(this.data.weight);
    if (!Number.isFinite(weight) || weight <= 0) { this.setData({ error: '请输入大于 0 的实际克重。' }); return; }
    this.setData({ loading: true, error: '' });
    try {
      const { report, baseUrl } = await api.analyze(this.data.photo, weight, this.data.mealType, this.data.note);
      api.rememberReport(report, baseUrl);
      this.updateSummary(api.cachedReports());
      this.setData({ photo: '', weight: '', note: '' });
      wx.navigateTo({
        url: '/pages/detail/index?id=' + encodeURIComponent(report.id) + '&base=' + encodeURIComponent(baseUrl),
        fail() { wx.showToast({ title: '报告已保存，请到记录查看', icon: 'none' }); },
      });
    } catch (error) { this.setData({ error: error.message }); }
    finally { this.setData({ loading: false }); }
  },
});
