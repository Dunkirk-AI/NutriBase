const api = require('../../utils/api');
Page({
  data: { baseUrl: '', testing: false, error: '', success: '', model: '' },
  onShow() { this.setData({ baseUrl: api.getBaseUrl() }); },
  onInput(event) { this.setData({ baseUrl: event.detail.value, error: '', success: '', model: '' }); },
  async save() {
    if (this.data.testing) return;
    let base;
    try { base = api.normalizeBaseUrl(this.data.baseUrl); }
    catch (error) { this.setData({ error: error.message }); return; }
    this.setData({ testing: true, error: '', success: '', model: '' });
    try {
      const health = await api.request('/health', base);
      if (!health || health.status !== 'ok') throw new Error('该地址不是有效的 NutriBase 服务，请检查端口和路径。');
      api.setBaseUrl(base);
      this.setData({ baseUrl: base, success: health.analysis_ready ? '连接成功，地址已保存，可以开始分析餐食。' : '地址已保存，服务在线。请先在后端 .env 中配置 DEEPSEEK_API_KEY。', model: health.model || '' });
    } catch (error) { this.setData({ error: error.message }); }
    finally { this.setData({ testing: false }); }
  },
  saveWithoutTest() {
    try {
      const base = api.setBaseUrl(this.data.baseUrl);
      this.setData({ baseUrl: base, error: '', success: '地址已保存，尚未验证服务连接。', model: '' });
    } catch (error) { this.setData({ error: error.message }); }
  },
});
