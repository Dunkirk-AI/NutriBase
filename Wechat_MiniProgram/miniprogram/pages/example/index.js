const example = require('../../data/example');
const { presentReport } = require('../../utils/report');
Page({ data: { report: presentReport(example) }, goAnalyze() { wx.switchTab({ url: '/pages/index/index' }); } });
