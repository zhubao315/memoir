const api = require('../../utils/api');
const { getApiBase, DEFAULT_API_BASE } = require('../../config');

Page({
  data: { mode: 'login', username: '', email: '', password: '', loading: false, apiBase: '' },

  onLoad() {
    if (api.getToken()) wx.switchTab({ url: '/pages/home/home' });
    this.setData({ apiBase: getApiBase() });
  },

  toggleMode() {
    this.setData({ mode: this.data.mode === 'login' ? 'register' : 'login' });
  },

  setApiBase() {
    wx.showModal({
      title: '服务器地址',
      editable: true,
      placeholderText: DEFAULT_API_BASE,
      success: (res) => {
        if (res.confirm && res.content) {
          const value = res.content.trim().replace(/\/+$/, '');
          wx.setStorageSync('memoir_api_base', value);
          this.setData({ apiBase: value });
        }
      },
    });
  },

  openPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  },

  async submit() {
    const { mode, username, email, password } = this.data;
    if (!username.trim() || !password) {
      wx.showToast({ title: '请填写用户名和密码', icon: 'none' });
      return;
    }
    if (mode === 'register' && !email.trim()) {
      wx.showToast({ title: '请填写邮箱', icon: 'none' });
      return;
    }
    this.setData({ loading: true });
    try {
      if (mode === 'register') {
        await api.request({
          path: '/api/auth/register',
          method: 'POST',
          auth: false,
          data: { username: username.trim(), email: email.trim(), password },
        });
        this.setData({ mode: 'login' });
        wx.showToast({ title: '注册成功，请登录', icon: 'none' });
        return;
      }
      const data = await api.request({
        path: '/api/auth/login',
        method: 'POST',
        auth: false,
        data: { username: username.trim(), password },
      });
      api.saveSession(data);
      wx.switchTab({ url: '/pages/home/home' });
    } catch (err) {
      wx.showToast({ title: err.message || '操作失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },
});
