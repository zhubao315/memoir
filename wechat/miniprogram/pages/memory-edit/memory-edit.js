const api = require('../../utils/api');
const { MOODS, MOOD_LABELS, shortDate } = require('../../utils/format');

Page({
  data: {
    id: '',
    title: '',
    entryDate: '',
    content: '',
    tagsText: '',
    moodIndex: 0,
    moodLabels: MOOD_LABELS,
    saving: false,
  },

  onLoad(query) {
    const today = shortDate(new Date().toISOString());
    this.setData({ id: query.id || '', entryDate: today });
    if (query.id) {
      wx.setNavigationBarTitle({ title: '编辑记忆' });
      this.load();
    } else {
      wx.setNavigationBarTitle({ title: '新的记忆' });
    }
  },

  async load() {
    try {
      const entry = await api.request({ path: '/api/entries/' + this.data.id });
      const moodIndex = Math.max(0, MOODS.indexOf(entry.mood));
      this.setData({
        title: entry.title,
        entryDate: shortDate(entry.entry_date),
        content: entry.content || '',
        tagsText: (entry.tags || []).join(', '),
        moodIndex,
      });
    } catch (err) {
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    }
  },

  onDate(e) { this.setData({ entryDate: e.detail.value }); },
  onMood(e) { this.setData({ moodIndex: Number(e.detail.value) }); },

  async save() {
    if (!this.data.title.trim()) {
      wx.showToast({ title: '请填写标题', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    const payload = {
      title: this.data.title.trim(),
      entry_date: this.data.entryDate,
      content: this.data.content,
      mood: MOODS[this.data.moodIndex],
      entry_type: 'memory',
      tags: this.data.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
    };
    try {
      if (this.data.id) {
        await api.request({ path: '/api/entries/' + this.data.id, method: 'PUT', data: payload });
      } else {
        await api.request({ path: '/api/entries', method: 'POST', data: payload });
      }
      wx.showToast({ title: '已保存', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 500);
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },
});
