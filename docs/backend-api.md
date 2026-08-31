# 源枢（Pivot）后端 API 文档

> 技术栈：Next.js 16（App Router）· Server Actions · mysql2 连接池 · jose(HS256) JWT · bcryptjs
>
> 本项目**无传统 REST 端点**，后端能力通过三类载体暴露：
> 1. **Server Actions**（`app/lib/actions/`）— 客户端可调用的写操作 / 客户端拉数接口
> 2. **DAL 数据访问层**（`app/lib/dal/`）— 仅限服务端组件调用的查询函数
> 3. **Auth 会话层**（`auth.ts`）+ **Middleware**（`middleware.ts`）— 鉴权与路由保护

---

## 目录

- [鉴权机制](#鉴权机制)
- [Server Actions](#server-actions)
  - [认证](#1-认证-actionsauthts)
  - [帖子](#2-帖子-actionspoststs)
  - [评论](#3-评论-actionscommentsts)
- [DAL 查询层（仅服务端）](#dal-查询层仅服务端)
- [通用类型](#通用类型)
- [数据库表结构](#数据库表结构)
- [环境变量](#环境变量)

---

## 鉴权机制

| 项目 | 说明 |
|---|---|
| 凭证 | JWT（HS256），载荷 `{ userId, exp }`（users 表主键），有效期 **7 天** |
| 存储 | Cookie `session-token`：`httpOnly` + `sameSite=lax` + 生产环境 `secure` |
| 密钥 | 环境变量 `JWT_SECRET` |
| 校验容差 | `clockTolerance: 60` 秒 |

### 路由保护规则（middleware.ts）

| 路径 | 规则 |
|---|---|
| `/login`、`/register`、`/api/*` | 公开；已持有有效 token 访问登录/注册页会被重定向到 `/mainpage` |
| `/mainpage/campuswall/create` | **需登录**；无有效 token → 重定向 `/login?callbackUrl={原路径}`，无效 token 会同时清除 cookie |
| 其它路径 | 放行 |

`auth.ts` 内部工具函数：

| 函数 | 签名 | 说明 |
|---|---|---|
| `createToken` | `(payload) => Promise<string>` | 签发 7 天期 JWT |
| `verifyToken` | `(token) => Promise<JWTPayload \| null>` | 校验失败返回 null，不抛错 |
| `setSessionCookie` / `clearSessionCookie` | `(token?) => Promise<void>` | 写入 / 删除会话 cookie |
| `getCurrentUserJWTP` | `() => Promise<JWTPayload \| null>` | 从 cookie 解析当前用户载荷 |
| `getCurrentUserJWTPid` | `() => Promise<number \| null>` | 直接取 userId |
| `getCurrentUserJWTPname` | `() => Promise<string \| null>` | 查库换算用户名（JWT 只存 id） |
| `requireAuth` | `(redirectTo?) => Promise<JWTPayload>` | 未登录时 `redirect('/login')`（会抛出 NEXT_REDIRECT 中断执行），已登录返回载荷 |

---

## Server Actions

约定：

- 所有 Action 位于 `'use server'` 文件中，经 `app/lib/actions/index.ts` 统一 re-export，客户端从 `@/app/lib/actions` 导入。
- 表单类 Action 的签名遵循 React `useActionState`：`(prevState, formData) => newState`。
- Action 内部调用 `redirect()` 时会抛出 `NEXT_REDIRECT`，各 Action 均会捕获并重新抛出以保持跳转语义。

### 1. 认证（actions/auth.ts）

#### `register(_prevState, formData): Promise<string | undefined>`

注册账号。成功时写入 bcrypt 哈希、自动签发会话 cookie 并 `redirect(redirectTo)`。

| formData 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `username` | string | ✅ | 注册账号名，不可重复 |
| `firstPassword` | string | ✅ | 密码 |
| `secondPassword` | string | ✅ | 确认密码 |
| `redirectTo` | string | ❌ | 成功后的跳转地址，默认 `/mainpage` |

返回（错误消息字符串，成功时不返回——直接跳转）：

- `'用户名或密码不合法！'` — username 或 firstPassword 为空
- `'账号已注册！'` — 用户名已存在
- `'两次输入的密码不同！'`
- `'注册失败，请稍后再试'` — 服务器异常

#### `login(_prevState, formData): Promise<string | undefined>`

登录。成功后签发 cookie 并 `redirect(redirectTo)`。

| formData 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `username` | string | ✅ | |
| `password` | string | ✅ | 支持 bcrypt 比对；含明文等值兼容分支（遗留逻辑，待迁移） |
| `redirectTo` | string | ❌ | 默认 `/mainpage` |

错误返回：`'用户不存在！'` / `'账号或密码错误！'` / `'登录失败，请稍后再试'`

#### `logout(): Promise<void>`

清除会话 cookie 后 `redirect('/')`。

---

### 2. 帖子（actions/posts.ts）

#### `createPost(formData): Promise<ActionResult>`

发布新帖。**隐式鉴权**：内部 `await requireAuth()`，未登录直接被踢到登录页。

| formData 字段 | 类型 | 必填 | 校验 |
|---|---|---|---|
| `title` | string | ✅ | trim 后 ≥ 2 字符 |
| `content` | string | ✅ | trim 后 ≥ 5 字符 |

作者由服务端会话推导：JWT 载荷直接携带 `userId`，写入 `author_id`，客户端无法伪造。

```ts
// ActionResult
{ success: true,  message: '帖子创建成功' }
{ success: false, message: '标题至少需要2个字符' | '内容至少需要5个字符'
                  | '帖子创建失败' | '数据库错误：无法写入帖子！' }
```

#### `handlePressPraise(postId: number, isPraised: boolean): Promise<string>`

点赞 / 取消点赞。`isPraised=true` 表示此前已赞（本次 `-1`），否则 `+1`。

⚠️ 已知限制：计数器直接增减，**无 `post_likes` 关联表去重**，同一用户可重复刷赞。

返回：`'点赞操作成功'` | `'点赞操作失败'` | `'无法点赞，请稍后再试'`

---

### 3. 评论（actions/comments.ts）

#### `createPostComment(prevState, formData): Promise<ActionResult>`

发表评论，同时给帖子的 `comment_count` +1（两条语句，未包事务）。内部 `await requireAuth()`。

评论者身份由服务端会话推导，客户端不可伪造。

| formData 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `content` | string | ✅ | 评论正文 |
| `postId` | string→number | ✅ | 通常用 `<input type="hidden" name="postId">` 携带 |

```ts
{ success: true,  message: '发布评论成功' }
{ success: false, message: '发布评论失败' }
```

#### `fetchPostComments(postId: number): Promise<PostCommentDB[]>`

按需拉取指定帖子的全部评论，按时间正序。作为 Server Action 暴露供客户端组件在打开弹窗时懒加载。查询失败时 `throw new Error('无法获取评论！')`。

```ts
// 返回元素结构 PostCommentDB
{
  postId: number;
  commentId: number;
  username: string;    // 评论者账号（LEFT JOIN users 得到）
  nickname: string;    // LEFT JOIN users 得到的昵称
  content: string;
  createTime: Date;    // 序列化后为 ISO 字符串
}
```

---

## DAL 查询层（仅服务端）

位置：`app/lib/dal/`，经 `app/lib/data.ts` 转发导出。**仅供 Server Component 使用，客户端禁止导入**（data.ts 头注释明确约束）。

#### `fetchPosts(): Promise<PostCardDB[] | null>`

全量帖子列表，单条 SQL `LEFT JOIN users` 带出作者昵称，按 `create_time DESC` 排序。失败抛 `'无法获取帖子！'`。

#### `fetchFilteredPosts(query: string): Promise<PostCardDB[] | null>`

搜索变体。`query` 对以下 6 列做模糊匹配（OR）：标题、作者账号、作者昵称、作者 QQ 号、正文、帖子类型。

#### `getUserInfo(username: string): Promise<User | null>`

按账号查单个用户公开信息（不含密码），查不到返回 `null`。

#### `getNickname(username: string): Promise<string>`

便捷封装：昵称缺失时回退返回 `username` 本身。

---

## 通用类型

定义于 `app/lib/types/`，经 `index.ts` 聚合导出（`@/app/lib/types`）：

```ts
type ActionResult = { message: string; success: boolean };

interface User {            // 公开信息（dal 返回）
  user_qq_number: string | null;
  username: string;
  sno: number | null;
  nickname: string;
  avatar: string | null;
  phone: string | null;
  user_group: string;       // 如 'normal'
  create_time: Date;
}

interface UserDB extends 全量字段;   // 含 password 哈希、id —— 仅 actions/auth.ts 使用

interface PostCardDB {      // fetchPosts / fetchFilteredPosts 行类型
  postId: number;
  title: string;
  authorQQNumber: number;
  authorUsername: string;
  authorNickname: string | null;   // JOIN users 可能为 null
  content: string | null;
  postType: string | null;
  viewCount: number;
  praiseCount: number;
  commentCount: number;
  shareCount: number;
  isDeleted: number;
  isAnonymous: number;
  imgsUrl: string | null;
  createTime: Date;
}

interface PostCommentDB;    // 见上文 fetchPostComments
```

> 约定：实体自身主键命名 `xxxId`（如 `postId`）；跨表引用使用表内原始列名映射（如 `username` 来自 `comment_username`）。

---

## 数据库表结构

项目暂无 schema 文件，以下自代码反推（MySQL，连接池配置见 `app/lib/db.ts`）：

```
users
├── id                    PK AI
├── username              登录名（唯一，注册与登录均 LIMIT 1 精确匹配）
├── password              bcrypt 哈希
├── user_qq_number        QQ 号（可空）
├── sno                   学号（可空）
├── nickname              昵称
├── avatar                头像 URL（可空）
├── phone                 手机号（可空）
├── user_group            用户组，注册默认 'normal'
└── create_time           DATETIME

post_cards
├── post_id               PK AI
├── author_id             INT，FK→ users.id（JOIN 取昵称/QQ/账号）
├── title / content       标题、正文
├── post_type             帖子类型标签（可空）
├── view_count / praise_count / comment_count / share_count / favorite_count   计数器
├── is_deleted / is_anonymous   0/1 标记
├── imgs_url              图片链接（可空）
└── create_time           DATETIME

post_comments
├── comment_id            PK AI
├── post_id               FK→ post_cards.post_id
├── user_id               INT，FK→ users.id（LEFT JOIN 取 username / nickname）
├── content               评论正文
└── create_time           DATETIME

user_praises（点赞记录，联合主键 user_id + post_id）
├── user_id               FK→ users.id
├── post_id               FK→ post_cards.post_id
└── create_time            DATETIME，默认 CURRENT_TIMESTAMP

user_favorites（收藏记录，联合主键 user_id + post_id）
├── user_id               FK→ users.id
├── post_id               FK→ post_cards.post_id
└── create_time            DATETIME，默认 CURRENT_TIMESTAMP
```

> 关联约定：`post_cards.author_id`、`post_comments.user_id` 均以 `users.id` 关联；JWT 载荷直接携带 `userId`，写入时经 `getCurrentUserJWTPid()` 取得。

**数据一致性风险点**：
- `INSERT post_comments` 与 `UPDATE comment_count+1` 未包事务；
- 点赞 / 收藏为幂等切换（查 user_praises / user_favorites 是否有记录 → 插入或删除），在事务内同步维护 `post_cards.praise_count` / `favorite_count`；帖子列表通过 LEFT JOIN 关系表带出当前用户的 isPraised / isFavorited。

---

## 环境变量

`app/lib/db.ts` 与 `auth.ts` 依赖：

| 变量 | 用途 |
|---|---|
| `DB_HOST` / `DB_PORT` | MySQL 地址 / 端口 |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | 数据库凭据与库名 |
| `JWT_SECRET` | JWT 签名密钥 |

---

*文档基于源码静态分析生成，若后续新增 Action 或表结构变更请同步更新本文件。*
