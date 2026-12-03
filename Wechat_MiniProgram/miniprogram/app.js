App({
  globalData: { latestReport: null },
  onLaunch() {
    const { getBaseUrl } = require('./utils/api');
    this.globalData.baseUrl = getBaseUrl();
  },
});
