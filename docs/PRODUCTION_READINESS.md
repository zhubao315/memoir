# Memoir 生产就绪标注（PROMPT 6 · 2026-12-15）

> 诚实口径：本文件逐项标注真实运行状态。**没有生产环境验证前，Private Memory Agent 保持 PENDING。**
> 证据基线：本地 `pytest` 38 passed（2026-12-15 R5 复跑，与 README L165 一致）；其余为代码审阅结论（CODE_DERIVED），非线上验证。

## 组件状态

| 组件 | 状态 | 证据 / 缺口 |
|---|---|---|
| FastAPI 后端 | VERIFIED（本地） | pytest 38 passed；生产部署 PENDING |
| React 前端 | NOT_TESTED（本轮） | 代码在库（frontend/）；本轮未跑构建/浏览器验证 |
| SQLite（开发/测试） | VERIFIED | config 默认 `sqlite:///./memoir.db`；测试使用 |
| PostgreSQL（生产） | PENDING | 配置支持 `postgresql+psycopg://`（core/config.py L44）；**未对真实 PG 做过迁移验证** |
| 本地文件存储 | VERIFIED（本地） | storage/local.py + 测试覆盖 |
| S3 对象存储 | PENDING | storage/s3.py 代码在库；无真实 bucket 验证 |
| Redis | PENDING | 仅 uploads/ratelimit 引用；无部署验证 |
| 任务队列 / Worker | PENDING | services/tasks.py 在库；失败恢复未演练 |
| AI Provider（LLM） | **MOCK**（默认） | ai/factory.py 默认 MockLLM；真实 Provider 未接入 |
| ASR | **MOCK**（默认） | factory.py 默认 MockASR；真实转写未接入 |
| TTS | PENDING | landing/公开静态站有部署记录；服务端 TTS 未验证 |
| RAG 检索 | **MOCK** | ai/retrieval.py 含 mock 路径；未接真实向量库 |
| 认证与会话 | CODE_DERIVED | services/auth.py + ratelimit.py；TEST_ACCOUNTS.md 为开发账号，非生产核验 |
| 用户隔离 | CODE_DERIVED | models/identity.py 有归属字段；**跨用户访问回归测试未独立成文** |
| 审计日志 | PARTIAL | identity/auth 有 audit 字样引用；无完整审计链路证据 |
| 备份与恢复 | PENDING | 无演练记录（备份成功 ≠ 恢复成功） |
| 监控告警 | PENDING | 无 |

## 生产就绪清单（未完成，按序）

1. PostgreSQL 迁移验证（对真实实例跑 alembic/建表 + 数据搬迁演练）
2. 文件存储部署（S3 或等价）+ 备份策略
3. 备份与恢复演练（至少一次完整恢复）
4. 用户隔离回归测试（跨用户访问必须全部拒绝，成文）
5. 认证与会话安全复核（生产密钥、会话过期、限速）
6. AI Provider 真实接入（替换 MockLLM，费用与隐私边界成文）
7. ASR 真实接入（替换 MockASR）
8. 任务队列与失败恢复（Worker 崩溃重入测试）
9. 审计日志全链路（谁、何时、访问了哪条记忆）
10. 监控和告警

## 记忆 Agent 安全红线（接入前必须全部满足）

- 原始录音、原始逐字稿**不可覆盖**（只增不改）
- AI 故事为独立版本；修改保留版本历史
- 每条记忆有来源引用（可追溯到原始输入）
- 任何查询都验证当前用户归属；禁止跨用户数据访问
- 家庭分享必须显式授权且可撤销

**结论：Private Memory Agent = PENDING。staging 环境（独立于生产数据的验证环境）建立并完成上表 1–10 前，不接入任何 Agent 检索。**
