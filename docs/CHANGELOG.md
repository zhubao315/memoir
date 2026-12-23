# Changelog

## Unreleased

### 新增
- **微信小程序 MVP（`wechat/`）**：原生小程序 7 页（登录/注册、首页统计、记忆列表与搜索、详情、新建/编辑、图片媒体鉴权显示、个人页与隐私说明）；请求封装含 token 刷新、上传与鉴权下载。
- 上传流水线：`miniprogram-ci` 脚本（upload/preview）与 `.github/workflows/wechat-miniprogram.yml`（手动触发，需 `WECHAT_APPID` / `WECHAT_PRIVATE_KEY` secrets）。
- 零依赖静态检查 `wechat/scripts/check-miniprogram.mjs`：页面齐全、JSON/JS/WXML/WXSS 合法、密钥扫描、发布占位符检查。
- 发布手册 `wechat/README.md`：前置条件（AppID、备案域名、审核）、上传、回滚。
- **状态说明**：代码就绪，但未发布上线；发布需要 AppID、上传密钥、已备案 HTTPS 域名与微信人工审核（外部事项）。
- **Memoir 记忆工作台 Web Demo（`landing/demo/`）**：本地优先 H5（localStorage）——记忆增删改查、搜索/心情/标签筛选、照片压缩存储、JSON 导入导出、深浅色主题、PWA 离线；第二轮新增时间轴视图、人生故事书（页内预览 + 打印/存 PDF + HTML/Markdown 导出）与语音口述（Web Speech API，支持时显示并提示音频可能上传至浏览器厂商）。第三轮新增分享包（可选 AES-GCM 口令加密）与合并导入（按 id/标题+日期去重，保留较新版本）、时间轴标签筛选、故事书书名/献词定制。第四轮新增回收站（软删除、30 天保留、恢复/彻底删除）、版本历史（编辑快照，最多 5 版，可恢复）、照片大图查看与存储配额提示。第五轮新增洞察视图（心情/年份/近 12 个月/常用标签分布）、详情页相关记忆，以及故事书封面模板（档案/纸白/墨色，随导出保留）。已部署 GitHub Pages。无需后端即可完整使用。

## 1.0.0 — 2026-11-17 — "Memoir Next" 系统性升级

### 新增
- 六大产品中心骨架：Life Studio / Memory Vault / Story Studio / Family Circle / Legacy Book / Digital Legacy。
- 200 条中文人生问题库（20 分类），启动幂等 seed。
- AI 访谈（动态追问）、7 模式故事生成、多版本与恢复、事实保护与生成日志。
- AI Provider Adapter（OpenAI-compatible / Anthropic-compatible / Local / Mock）与 ASR Adapter。
- RAG 私人记忆问答（用户隔离 + 引用来源）。
- 家庭空间、角色权限、邀请 token。
- 回忆录书籍/章节、PDF/Markdown/JSON 导出、二维码与撤销。
- 数字遗产显式授权策略与人工审核流程。
- React + TypeScript + Vite SPA，新设计系统、响应式、老年简洁模式。
- Alembic 迁移 + 非破坏性 legacy 数据迁移脚本。
- Docker Compose 部署栈、`.env.example`、API 文档。
- pytest 测试集（11 项）。

### 变更（向后兼容）
- 后端从单文件 `main.py` 模块化到 `backend/app/`，但 `uvicorn main:app` 与全部旧 REST API 路径保持不变。
- JWT `sub` 由 username 改为 UUID（兼容旧 token）；新增 refresh token 与撤销。
- CORS 由 `*` 改为白名单；上传路径改为可配置存储适配器。

### 修复
- 媒体查看端点 `GET /api/media/{id}/file` 原本缺失（前端 404），现已实现并带所有权校验。
- 媒体上传新增类型/文件头/大小校验，杜绝任意文件上传。

### 数据
- 不删除、不覆盖原 SQLite 与任何旧表；新增领域表通过 Alembic 创建；legacy 数据通过脚本非破坏性复制。
