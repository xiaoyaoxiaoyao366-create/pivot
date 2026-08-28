import { z } from 'zod';

/** 取出 Zod 的第一条错误信息，供 Server Action 沿用现有字符串 / ActionResult 形状 */
export function firstIssueMessage(
  error: z.ZodError,
  fallback = '数据不合法',
): string {
  return error.issues[0]?.message ?? fallback;
}

export function formValues(formData: FormData): Record<string, FormDataEntryValue> {
  return Object.fromEntries(formData.entries());
}

export const usernameSchema = z
  .string({ error: '用户名或密码不合法！' })
  .trim()
  .min(1, '用户名或密码不合法！')
  .max(64, '用户名或密码不合法！')
  .regex(/^[a-zA-Z0-9_]+$/, '用户名或密码不合法！');

/** 注册密码：与前端 minLength={6} 对齐，并限制 bcrypt 的 72 字节上限 */
export const registerPasswordSchema = z
  .string({ error: '用户名或密码不合法！' })
  .min(6, '用户名或密码不合法！')
  .max(72, '用户名或密码不合法！');

/** 登录密码：必填即可，避免拦住历史短密码账号 */
export const loginPasswordSchema = z
  .string({ error: '用户名或密码不合法！' })
  .min(1, '用户名或密码不合法！')
  .max(72, '用户名或密码不合法！');

/** 仅允许站内相对路径，防止开放重定向 */
export const redirectToSchema = z.preprocess((value) => {
  if (typeof value !== 'string' || value.length === 0) return '/mainpage';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/mainpage';
  }
  return value;
}, z.string());

export const registerSchema = z
  .object({
    username: usernameSchema,
    firstPassword: registerPasswordSchema,
    secondPassword: z.string({ error: '两次输入的密码不同！' }),
    redirectTo: redirectToSchema,
  })
  .refine((data) => data.firstPassword === data.secondPassword, {
    message: '两次输入的密码不同！',
    path: ['secondPassword'],
  });

export const loginSchema = z.object({
  username: usernameSchema,
  password: loginPasswordSchema,
  redirectTo: redirectToSchema,
});

export const postIdSchema = z.coerce
  .number({ error: '帖子 ID 不合法' })
  .int('帖子 ID 不合法')
  .positive('帖子 ID 不合法');

export const createPostSchema = z.object({
  title: z
    .string({ error: '标题至少需要2个字符' })
    .trim()
    .min(2, '标题至少需要2个字符')
    .max(50, '标题最多50个字符'),
  content: z
    .string({ error: '内容至少需要5个字符' })
    .trim()
    .min(5, '内容至少需要5个字符')
    .max(2000, '内容最多2000个字符'),
  anonymous: z.preprocess(
    (value) => (value === true || value === 'true' || value === 'on' || value === '1' ? 1 : 0),
    z.union([z.literal(0), z.literal(1)], { error: '匿名参数不合法' }),
  ),
});

export const sharePostSchema = z.object({
  postId: postIdSchema,
});

export const viewPostSchema = z.object({
  postId: postIdSchema,
});

export const deletePostSchema = z.object({
  postId: postIdSchema,
});

export const createCommentSchema = z.object({
  content: z
    .string({ error: '评论内容不能为空' })
    .trim()
    .min(1, '评论内容不能为空')
    .max(500, '评论最多500个字符'),
  postId: postIdSchema,
});

export const fetchCommentsSchema = z.object({
  postId: postIdSchema,
});

export const searchQuerySchema = z
  .string({ error: '搜索关键词不合法' })
  .max(200, '搜索关键词过长')
  .transform((value) => value.trim());

/** QQ 同步分类：名称 2-12 字，目标页面三选一 */
export const qqCategorySchema = z.object({
  name: z
    .string({ error: '分类名需要2-12个字符' })
    .trim()
    .min(2, '分类名需要2-12个字符')
    .max(12, '分类名需要2-12个字符'),
  page: z.enum(['campuswall', 'resources', 'activities'], {
    error: '目标页面不合法',
  }),
});

export const qqCategoryNameSchema = z
  .string({ error: '分类名不合法' })
  .trim()
  .min(2, '分类名需要2-12个字符')
  .max(12, '分类名需要2-12个字符');

export const campusWallSearchParamsSchema = z.object({
  query: searchQuerySchema.catch(''),
  postId: z
    .string()
    .optional()
    .transform((value) => {
      if (!value) return null;
      const parsed = postIdSchema.safeParse(value);
      return parsed.success ? parsed.data : null;
    }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type SharePostInput = z.infer<typeof sharePostSchema>;
export type ViewPostInput = z.infer<typeof viewPostSchema>;
export type DeletePostInput = z.infer<typeof deletePostSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CampusWallSearchParams = z.infer<typeof campusWallSearchParamsSchema>;
