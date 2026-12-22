const api = require('../../utils/api');

Page({
  data: { user: {} },
  onShow() { this.setData({ user: api.getUser() || {} }); },

  openPrivacy() { wx.navigateTo({ url: '/pages/privacy/privacy' }); },

  openAbout() {
    wx.showModal({
      title: 'Memoir',
      content: '个人记忆、人生故事与数字传承。Your Life. Your Stories. Your Legacy.',
      showCancel: false,
    });
  },

  logout() {
    wx.showModal({
      title: '退出登录',
      content: '本机保存的登录状态将被清除。',
      success: (res) => {
        if (!res.confirm) return;
        api.clearSession();
        wx.reLaunch({ url: '/pages/login/login' });
      },
    });
  },
});
