# 源枢（Pivot）

校园社区 Web 应用：校园墙、二手资源、活动信息、个人主页与账号设置。

技术栈：**Next.js 16**（App Router）· **React 19** · **MySQL**（mysql2）· **JWT**（jose）· **Tailwind CSS 4** · **Zod** · **DeepSeek / OpenAI SDK**（二手帖 LLM 分类）。

更细的后端接口说明见 [docs/backend-api.md](docs/backend-api.md)。

## 功能概览

| 模块 | 路径 | 说明 |
|------|------|------|
| 首页 | `/mainpage` | 登录后主入口 |
| 校园墙 | `/mainpage/campuswall` | 帖子流、点赞/收藏/评论、发帖（发帖需登录） |
| 二手资源 | `/mainpage/resources` | 「源枢二手资源系统」：搜索、出售/求购/类型/价格筛选、瀑布流按需加载 |
| 活动信息 | `/mainpage/activities` | 管理员看活动板；普通用户显示「正在开发」提示页 |
| 设置 | `/mainpage/settings` | 更改源枢号（username）、昵称 |
| 个人主页 | `/mainpage/profile` | 用户资料 |
| 登录 / 注册 | `/login`、`/register` | JWT Cookie 会话 |

鉴权：Cookie `session-token`（HS256 JWT，载荷含 `userId`）。路由保护见 `proxy.ts`。

## 本地启动

### 环境要求

- Node.js 20+
- pnpm 10（见 `packageManager`）
- MySQL 8+

### 安装与配置

```bash
pnpm install
cp .env.example .env.local
```

在 `.env.local` 中配置（示例）：

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=你的密码
DB_NAME=my_app
DB_PORT=3306

JWT_SECRET=请换成足够长的随机串

# 二手导入脚本 / LLM 分类（可选，导入时需要）
LLM_API_KEY=
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=deepseek-v4-flash
```

### 运行

```bash
pnpm run dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)。

常用脚本：

| 命令 | 说明 |
|------|------|
| `pnpm run dev` | 开发服务器；启动时通过 `instrumentation.ts` 注册 QCE 定时同步 |
| `pnpm run build` / `pnpm start` | 生产构建与启动 |
| `pnpm lint` | ESLint |
| `pnpm import:second-hand -- <json路径>` | 从 QQ 群导出 JSON 提取二手帖并入库 |
| `pnpm import:second-hand -- <json路径> --dry-run` | 只打印 LLM 结果，不写库 |

## 二手数据导入

脚本：[scripts/import-second-hand.ts](scripts/import-second-hand.ts)

流程概要：

1. 预过滤（丢系统消息、无文字消息；`forward` 递归拆成单条。QCE API 的合并转发会先归一成这种 `forward`）
2. 按库中已有 `source_msg_id` **预处理去重**（已入库消息不送 LLM）
3. 批量调用 LLM 判断是否二手买卖并抽取物品名 / 求购出售 / 价格 / 类型
4. 按 QQ 号（uin）查/建 `users`，写入 `second_hand_posts`（`INSERT IGNORE` 兜底）

示例：

```bash
pnpm import:second-hand -- app/lib/example.json --dry-run
pnpm import:second-hand -- "qce-exports/scheduled-exports/某群导出.json"
```

### QCE 自动入库（开发态）

- `instrumentation.ts` 在 Node runtime 启动时调用 `startQceIngest()`
- 不再监听导出目录，而是**定时调 QCE HTTP API** 增量拉群消息，归一化后走同一条导入管道
- 增量游标：`qce-exports/sync-state.json` 的 `lastRunAt`；`qce-exports/` 已在 `.gitignore` 中
- 去重兜底：库中 `source_msg_id` 唯一索引 + `INSERT IGNORE`，窗口重叠不会重复入库
- **群白名单存在数据库 `qce_sync_groups` 表**：管理员登录后侧栏「项目管理」可勾选要拉取的群，保存后下一轮拉取生效。首次使用先跑 `pnpm migrate:qce-sync-groups` 建表。表不存在时回退到环境变量 `QCE_SYNC_GROUPS`

`.env.local` 需要：

| 变量 | 说明 |
|------|------|
| `QCE_BASE_URL` | 默认 `http://127.0.0.1:40653` |
| `QCE_ACCESS_TOKEN` | QCE 容器 `security.json` 里的 accessToken |
| `QCE_SYNC_GROUPS` | 逗号分隔的二手群号白名单（**备用**：管理员在「项目管理」页面配置后，以数据库为准） |
| `QCE_SYNC_INTERVAL_MS` | 轮询间隔，默认 5 分钟 |
| `QCE_SYNC_LOOKBACK_MS` | 首次运行回看窗口，默认 24 小时 |

请保证 QCE 容器在跑且 `pnpm run dev` 保持运行。

## 项目结构（简）

```
app/
  lib/
    actions/          # Server Actions（auth、posts、comments、second-hand…）
    dal/              # 仅服务端数据访问
    validations/      # Zod 校验
    qce-ingest.ts     # 定时调 QCE API 拉消息并触发导入
    qce-client.ts     # QCE HTTP API 客户端与格式归一化
    import-second-hand.ts # 二手导入管道（CLI 与定时同步共用）
  mainpage/           # 登录后业务页面
  ui/                 # 组件与布局
scripts/
  import-second-hand.ts
  load-env.ts         # 脚本加载 .env.local
docs/
  backend-api.md      # API / 表结构说明
auth.ts               # JWT 会话
proxy.ts              # 路由鉴权（Next 16 proxy）
instrumentation.ts    # 进程启动钩子（QCE 定时同步）
```

## 角色说明

- `users.user_group = 'admin'`：可访问活动信息完整页、侧栏「功能测试」等
- `normal`：活动页仅见开发中提示；其它公开浏览能力以 `proxy.ts` 为准

## 相关文档

- [docs/backend-api.md](docs/backend-api.md) — Server Actions、DAL、表结构、鉴权
- [Next.js Documentation](https://nextjs.org/docs)
