const { getToken, getUser } = require('./utils/api');

App({
  globalData: { user: null },
  onLaunch() {
    this.globalData.user = getUser();
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/login' });
    }
  },
});
