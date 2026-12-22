const api = require('../../utils/api');
const { shortDate } = require('../../utils/format');

Page({
  data: { entries: [], filtered: [], q: '', loading: true },

  onShow() {
    if (!api.getToken()) return;
    this.load();
  },

  async onPullDownRefresh() {
    await this.load();
    wx.stopPullDownRefresh();
  },

  async load() {
    this.setData({ loading: true });
    try {
      const entries = (await api.request({ path: '/api/entries' })) || [];
      const normalized = entries.map((e) => ({
        id: e.id,
        title: e.title,
        date: shortDate(e.entry_date),
        preview: (e.content || '').slice(0, 60) || '（无正文）',
        tags: e.tags || [],
        media_count: e.media_count || 0,
      }));
      this.setData({ entries: normalized });
      this.applyFilter();
    } catch (err) {
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  applyFilter() {
    const q = (this.data.q || '').trim().toLowerCase();
    const filtered = !q
      ? this.data.entries
      : this.data.entries.filter((e) =>
          (e.title + ' ' + e.preview + ' ' + e.tags.join(' ')).toLowerCase().includes(q),
        );
    this.setData({ filtered });
  },

  open(e) { wx.navigateTo({ url: '/pages/memory-detail/memory-detail?id=' + e.currentTarget.dataset.id }); },
  create() { wx.navigateTo({ url: '/pages/memory-edit/memory-edit' }); },
});
