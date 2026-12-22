const { getApiBase } = require('../config');

const ACCESS = 'memoir_access_token';
const REFRESH = 'memoir_refresh_token';
const USER = 'memoir_user';

function getToken() { return wx.getStorageSync(ACCESS) || ''; }
function getUser() {
  try { return wx.getStorageSync(USER) || null; } catch (e) { return null; }
}
function saveSession(data) {
  if (data.access_token) wx.setStorageSync(ACCESS, data.access_token);
  if (data.refresh_token) wx.setStorageSync(REFRESH, data.refresh_token);
  if (data.user) wx.setStorageSync(USER, data.user);
}
function clearSession() {
  wx.removeStorageSync(ACCESS);
  wx.removeStorageSync(REFRESH);
  wx.removeStorageSync(USER);
}

function raw(opts) {
  const method = opts.method || 'GET';
  const header = Object.assign({}, opts.header || {});
  if (opts.auth !== false && getToken()) header.Authorization = 'Bearer ' + getToken();
  return new Promise((resolve, reject) => {
    wx.request({
      url: getApiBase() + opts.path,
      method,
      data: opts.data,
      header,
      success: resolve,
      fail: (err) => reject(new Error(err.errMsg || '网络请求失败')),
    });
  });
}

async function tryRefresh() {
  const refreshToken = wx.getStorageSync(REFRESH);
  if (!refreshToken) return false;
  try {
    const res = await raw({
      path: '/api/v1/auth/refresh',
      method: 'POST',
      data: { refresh_token: refreshToken },
      auth: false,
    });
    if (res.statusCode === 200 && res.data && res.data.access_token) {
      wx.setStorageSync(ACCESS, res.data.access_token);
      if (res.data.refresh_token) wx.setStorageSync(REFRESH, res.data.refresh_token);
      return true;
    }
  } catch (e) { /* fall through to logout */ }
  clearSession();
  return false;
}

async function request(opts) {
  let res = await raw(opts);
  if (res.statusCode === 401 && opts.auth !== false && wx.getStorageSync(REFRESH)) {
    if (await tryRefresh()) res = await raw(opts);
  }
  if (res.statusCode === 401) {
    clearSession();
    wx.reLaunch({ url: '/pages/login/login' });
    throw new Error('登录已过期');
  }
  if (res.statusCode >= 200 && res.statusCode < 300) return res.data;
  const detail = res.data && (res.data.detail || res.data.message);
  throw new Error(typeof detail === 'string' ? detail : '请求失败 (' + res.statusCode + ')');
}

function uploadFile(opts) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: getApiBase() + opts.path,
      filePath: opts.filePath,
      name: opts.name || 'file',
      formData: opts.formData || {},
      header: { Authorization: 'Bearer ' + getToken() },
      success: (res) => {
        let data = {};
        try { data = JSON.parse(res.data || '{}'); } catch (e) { /* keep {} */ }
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(data);
        else reject(new Error(data.detail || '上传失败 (' + res.statusCode + ')'));
      },
      fail: (err) => reject(new Error(err.errMsg || '上传失败')),
    });
  });
}

function downloadFile(path) {
  return new Promise((resolve, reject) => {
    wx.downloadFile({
      url: getApiBase() + path,
      header: { Authorization: 'Bearer ' + getToken() },
      success: (res) => {
        if (res.statusCode === 200) resolve(res.tempFilePath);
        else reject(new Error('下载失败 (' + res.statusCode + ')'));
      },
      fail: (err) => reject(new Error(err.errMsg || '下载失败')),
    });
  });
}

module.exports = {
  request, uploadFile, downloadFile,
  saveSession, clearSession, getToken, getUser,
};
