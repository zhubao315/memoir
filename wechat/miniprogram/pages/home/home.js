const api = require('../../utils/api');
const { shortDate } = require('../../utils/format');

Page({
  data: { user: {}, stats: {}, recent: [], loading: true },

  onShow() {
    if (!api.getToken()) return;
    this.setData({ user: api.getUser() || {} });
    this.load();
  },

  async onPullDownRefresh() {
    await this.load();
    wx.stopPullDownRefresh();
  },

  async load() {
    this.setData({ loading: true });
    try {
      const [stats, entries] = await Promise.all([
        api.request({ path: '/api/stats' }),
        api.request({ path: '/api/entries' }),
      ]);
      const recent = (entries || []).slice(0, 5).map((e) => ({
        id: e.id,
        title: e.title,
        date: shortDate(e.entry_date),
        preview: (e.content || '').slice(0, 40) || '（无正文）',
      }));
      this.setData({ stats: stats || {}, recent });
    } catch (err) {
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  createMemory() { wx.navigateTo({ url: '/pages/memory-edit/memory-edit' }); },
  openAll() { wx.switchTab({ url: '/pages/memories/memories' }); },
  openMemory(e) { wx.navigateTo({ url: '/pages/memory-detail/memory-detail?id=' + e.currentTarget.dataset.id }); },
});
