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
| `pnpm run dev` | 开发服务器；启动时会通过 `instrumentation.ts` 注册 QCE 导出目录监听 |
| `pnpm run build` / `pnpm start` | 生产构建与启动 |
| `pnpm lint` | ESLint |
| `pnpm migrate` | 执行 `migrations/` 里尚未应用的 SQL |
| `pnpm import:second-hand -- <json路径>` | 从 QQ 群导出 JSON 提取二手帖并入库 |
| `pnpm import:second-hand -- <json路径> --dry-run` | 只打印 LLM 结果，不写库 |

## 二手数据导入

脚本：[scripts/import-second-hand.ts](scripts/import-second-hand.ts)

流程概要：

1. 预过滤（丢系统消息、无文字消息；`forward` 递归拆成单条）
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
- 监听目录：**`qce-exports/scheduled-exports/`**（不是 `exports/`）
- 有新的 `.json` 时自动执行 `import:second-hand`，成功后删除该文件
- `qce-exports/` 已在 `.gitignore` 中

请保证 QCE 定时导出路径与上述目录一致，且 `pnpm run dev` 保持运行。

## 项目结构（简）

```
app/
  lib/
    actions/          # Server Actions（auth、posts、comments、second-hand…）
    dal/              # 仅服务端数据访问
    validations/      # Zod 校验
    qce-ingest.ts     # 监听 QCE 导出并触发导入
  mainpage/           # 登录后业务页面
  ui/                 # 组件与布局
scripts/
  migrate.ts          # 按序号执行 migrations/*.sql
  import-second-hand.ts
  load-env.ts         # 脚本加载 .env.local
migrations/           # 数据库结构变更（001_init.sql 起）
docs/
  backend-api.md      # API / 表结构说明
auth.ts               # JWT 会话
proxy.ts              # 路由鉴权（Next 16 proxy）
instrumentation.ts    # 进程启动钩子（QCE 监听）
```

## 角色说明

- `users.user_group = 'admin'`：可访问活动信息完整页、侧栏「功能测试」等
- `normal`：活动页仅见开发中提示；其它公开浏览能力以 `proxy.ts` 为准

## 相关文档

- [docs/backend-api.md](docs/backend-api.md) — Server Actions、DAL、表结构、鉴权
- [Next.js Documentation](https://nextjs.org/docs)
