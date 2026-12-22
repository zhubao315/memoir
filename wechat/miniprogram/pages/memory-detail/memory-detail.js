const api = require('../../utils/api');
const { moodLabel } = require('../../utils/format');

Page({
  data: { id: '', entry: null, media: [], moodLabel: '' },

  onLoad(query) {
    this.setData({ id: query.id || '' });
  },

  onShow() {
    if (this.data.id) this.load();
  },

  async load() {
    try {
      const entry = await api.request({ path: '/api/entries/' + this.data.id });
      this.setData({ entry, moodLabel: moodLabel(entry.mood) });
      const media = (await api.request({ path: '/api/entries/' + this.data.id + '/media' })) || [];
      this.setData({ media: media.map((m) => ({ ...m, localPath: '' })) });
      this.loadImages();
    } catch (err) {
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    }
  },

  async loadImages() {
    const items = this.data.media;
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].file_type !== 'photo') continue;
      try {
        const localPath = await api.downloadFile('/api/media/' + items[i].id + '/file');
        this.setData({ ['media[' + i + '].localPath']: localPath });
      } catch (err) {
        this.setData({ ['media[' + i + '].error']: err.message || '下载失败' });
      }
    }
  },

  edit() { wx.navigateTo({ url: '/pages/memory-edit/memory-edit?id=' + this.data.id }); },

  remove() {
    wx.showModal({
      title: '删除记忆',
      content: '删除后不可恢复，确定吗？',
      confirmColor: '#B3554A',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await api.request({ path: '/api/entries/' + this.data.id, method: 'DELETE' });
          wx.showToast({ title: '已删除', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 500);
        } catch (err) {
          wx.showToast({ title: err.message || '删除失败', icon: 'none' });
        }
      },
    });
  },
});
