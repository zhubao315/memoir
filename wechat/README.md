# Memoir 微信小程序（MVP）

> **状态：代码就绪（CODE_READY）· 未发布（NOT_PUBLISHED）**
> 本目录包含可编译的原生小程序与上传流水线。**上线**还差三件外部事项：AppID、已备案的 HTTPS 后端域名、微信审核（见下）。

## 1. 已实现的能力（MVP）

| 页面 | 功能 |
|:---|:---|
| 登录 / 注册 | 用户名 + 密码；注册后回登录；令牌存本机 storage，401 自动 refresh 一次 |
| 首页 | 统计（记忆/媒体/标签）、最近 5 条、快捷新建 |
| 记忆 | 列表、搜索（标题/正文/标签）、下拉刷新 |
| 记忆详情 | 正文、心情、标签、图片媒体（带鉴权下载后显示）、编辑、删除 |
| 新建 / 编辑 | 标题、日期、心情、正文、标签 |
| 我的 | 账号信息、隐私政策、关于、退出登录 |
| 隐私 | 隐私说明模板（**发布前必须按实际部署审阅**） |

**不在 MVP 内**：家族、故事书、关系图谱、数字遗产、AI 生成、音视频播放、离线模式、分享卡片。

## 2. 技术结构

```
wechat/
├── project.config.json      # 微信开发者工具项目配置（appid 占位 touristappid）
├── miniprogram/
│   ├── app.js / app.json / app.wxss
│   ├── config.js            # API_BASE（必须在公众平台白名单）
│   ├── utils/api.js         # 请求封装：token、refresh、上传、鉴权下载
│   ├── utils/format.js
│   └── pages/…              # 7 个页面
├── scripts/
│   ├── check-miniprogram.mjs # 静态检查（CI 同款）
│   └── upload.mjs            # miniprogram-ci 上传 / 预览
└── package.json
```

后端复用 Memoir 现有 FastAPI：`/api/auth/*`、`/api/entries*`、`/api/media/*`、`/api/stats`、`/api/v1/auth/refresh`。**没有改后端代码。**

## 3. 本地开发

前置：微信开发者工具（官方支持 Windows / macOS；Linux 无官方版本）。

```bash
# 导入项目：微信开发者工具 → 导入 → 选择 wechat/ 目录
# AppID 可先用「测试号 / touristappid」预览
npm --prefix wechat install          # 安装 miniprogram-ci（仅上传/预览需要）
```

- 登录页底部「设置服务器地址」可临时改 API 地址（存本机 storage），用于真机调试。
- 后端本地启动见仓库根 README；手机预览时不能填 `localhost`，需局域网 IP 或 HTTPS 域名。

## 4. 发布前置条件（外部，需要运营者完成）

| # | 事项 | 为什么必须 | 状态 |
|:--:|:---|:---|:---|
| 1 | 微信公众平台注册小程序，拿到 **AppID** | 上传、审核、发布的唯一身份 | ⏳ 待提供 |
| 2 | 生成 **上传密钥**（开发管理 → 开发设置 → 小程序代码上传密钥） | `miniprogram-ci` 上传凭证 | ⏳ 待提供 |
| 3 | **小程序备案**（中国境内主体） | 未备案不能发布 | ⏳ 待确认主体 |
| 4 | **HTTPS 域名**（已 ICP 备案）+ 部署 Memoir 后端 | request 合法域名要求 HTTPS、域名（不能是 IP/端口/路径） | ⏳ 待提供 |
| 5 | 在公众平台配置 **request / uploadFile / downloadFile 合法域名** | 否则真机请求被拦截 | ⏳ 等域名 |
| 6 | 隐私政策定稿 + 用户隐私保护指引 | 审核必查（本项目已含模板页） | ⏳ 需审阅 |
| 7 | 选择服务类目（如「工具 → 信息管理」） | 类目影响资质要求 | ⏳ 待确认 |
| 8 | 提交审核 → 通过 → 发布 | 审核是人工的，代码无法代替 | ⏳ 无法自动完成 |

> **诚实说明**：没有 AppID、密钥、备案域名，任何人都无法把小程序发布上线。本仓库提供的是可上传的代码与流水线，不是已上线的服务。

## 5. 上传与发布

### 方式 A：GitHub Actions（推荐）

1. 在仓库 Settings → Secrets and variables → Actions 添加：
   - `WECHAT_APPID`
   - `WECHAT_PRIVATE_KEY`（上传密钥文件内容，完整 PEM）
2. Actions → **WeChat Mini Program** → Run workflow，填版本号与说明。
3. 上传成功后到 [微信公众平台](https://mp.weixin.qq.com) → 版本管理 → 提交审核 → 发布。

### 方式 B：本地

```bash
cd wechat
npm install
export WECHAT_APPID=wx...
export WECHAT_PRIVATE_KEY=/secure/path/private.wx.key
export WECHAT_VERSION=0.1.0
export WECHAT_DESC="Memoir mini program MVP"
npm run upload
# 预览二维码：npm run preview
```

### 发布 / 回滚

- 发布：公众平台 → 版本管理 → 提交审核 → 审核通过后「发布」。
- 回滚：版本管理 → 线上版本 → 选择历史版本回退（分钟级，无需重新审核旧版本）。
- 灰度：审核通过后可选全量发布或分阶段发布。

## 6. 质量门禁

```bash
cd wechat
node scripts/check-miniprogram.mjs           # 静态：页面齐全、JSON/JS/WXSS/WXML、密钥扫描
node scripts/check-miniprogram.mjs --release # 发布模式：占位符也视为错误
```

CI 工作流：`.github/workflows/wechat-miniprogram.yml`（手动触发，上传前自动跑检查）。

## 7. 已知限制与后续

- 运行时行为（真机渲染、授权弹窗、上传）**未在本服务器验证**：需要微信开发者工具或真机，Linux 服务器无法运行小程序运行时。
- 媒体仅支持图片显示；音视频需要额外的播放器与鉴权方案。
- 无隐私授权弹窗（`__usePrivacyCheck__`）；启用前需按官方文档接入隐私接口。
- 后端未做小程序专用 CORS（小程序原生请求不受浏览器 CORS 限制，但 web-view 方案会受限）。
- 下一步：家族/故事书页、AI 追问式记忆采集、离线草稿、分享卡片。
