/**
 * 服务器地址配置。
 *
 * 发布前必须改成已在微信公众平台「开发管理 → 服务器域名 → request 合法域名」
 * 白名单中的 HTTPS 域名（不能是 IP，不能带路径）。
 * 开发阶段可在登录页「设置服务器地址」临时覆盖（仅存本机 storage）。
 */
const DEFAULT_API_BASE = 'https://your-domain.example.com';

function getApiBase() {
  const override = wx.getStorageSync('memoir_api_base');
  return (override || DEFAULT_API_BASE).replace(/\/+$/, '');
}

module.exports = { DEFAULT_API_BASE, getApiBase };
