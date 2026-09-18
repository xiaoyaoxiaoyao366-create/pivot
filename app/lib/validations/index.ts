import { z } from 'zod';

/** 取出 Zod 的第一条错误信息，供 Server Action 沿用现有字符串 / ActionResult 形状 */
export function firstIssueMessage(
  error: z.ZodError,
  fallback = '数据不合法',
): string {
  return error.issues[0]?.message ?? fallback;
}

// 取出 FormData 的值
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

/** 更改用户名：复用注册/登录的 username 规则 */
export const changeUsernameSchema = z.object({
  username: usernameSchema,
});

/** 昵称：允许中文与常见字符，去除首尾空白 */
export const nicknameSchema = z
  .string({ error: '昵称不合法！' })
  .trim()
  .min(1, '昵称不能为空')
  .max(32, '昵称最长 32 个字符')
  .refine((value) => !/[\u0000-\u001F\u007F]/.test(value), '昵称包含非法字符');

export const changeNicknameSchema = z.object({
  nickname: nicknameSchema,
});

export const changeUserQQNumberSchema = z.object({
  userQQNumber: z
    .string({ error: 'QQ号不合法！' })
    .trim()
    .max(11, 'QQ号最长11位')
    .regex(/^$|^[0-9]+$/, 'QQ号只能包含数字')
    .transform((value) => (value === '' ? null : value)),
});

// 头像最大大小为2MB
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

// 头像支持的格式
export const AVATAR_MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
} as const;

/** 头像文件：走 FormData.get('avatar')，不要塞进 formValues */
export const avatarFileSchema = z
  // 必须是文件
  .instanceof(File, { error: '请选择图片' })
  // 文件不能为空
  .refine((file) => file.size > 0, '请选择图片')
  // 文件不能超过2MB
  .refine((file) => file.size <= AVATAR_MAX_BYTES, '图片不能超过 2MB')
  // 文件格式必须支持
  .refine(
    (file) => file.type in AVATAR_MIME_TO_EXT,
    '仅支持 JPG / PNG / WebP / GIF',
  );

/** 帖子图片数量上限 */
export const MAX_POST_IMAGES = 9;

/** 帖子图片：走 FormData.getAll('images')，逐张复用头像的文件规则 */
export const postImagesSchema = z
  .array(avatarFileSchema, { error: '图片不合法' })
  .max(MAX_POST_IMAGES, `最多 ${MAX_POST_IMAGES} 张图片`);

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

/** 二手帖分享累计，复用 postIdSchema */
export const shareSecondHandPostSchema = z.object({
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

export const managementSearchParamsSchema = z.object({
  query: searchQuerySchema.catch(''),
});

export const userIdSchema = z.coerce
  .number({ error: '用户 ID 不合法' })
  .int('用户 ID 不合法')
  .positive('用户 ID 不合法');

export const setUserBannedSchema = z.object({
  userId: userIdSchema,
  banned: z.preprocess(
    (value) => value === true || value === 'true' || value === '1' || value === 'on',
    z.boolean(),
  ),
});

/** 无限滚动加载更多帖子 */
export const fetchMorePostsSchema = z.object({
  cursor: z.object({
    createTime: z.string().min(1, '游标不合法'),
    postId: postIdSchema,
  }),
  query: searchQuerySchema.catch(''),
});



export const SECOND_HAND_SELLING_TYPES = ['出售', '求购'] as const;
export const SECOND_HAND_POST_TYPES = [
  '其他',
  '学习资料',
  '生活用品',
  '电子产品',
  '服饰鞋包',
  '交通工具',
  '健身运动',
] as const;

/** 价格筛选上限（元）；对应 cent 上限为 ×100 */
export const MAX_PRICE_YUAN = 1_000_000;

const optionalFilterEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .optional()
    .transform((value) => {
      if (!value || value === '全部') return null;
      return (values as readonly string[]).includes(value) ? value : null;
    });

/** URL 价格（元）→ 合法非负数字或 null */
const optionalPriceYuanParam = z.preprocess((value) => {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE_YUAN) return null;
  return n;
}, z.number().nullable());

const negotiableParam = z.preprocess(
  (value) => value === '1' || value === 'true' || value === true,
  z.boolean(),
);

function yuanToCent(yuan: number): number {
  return Math.round(yuan * 100);
}

const priceFilterFields = {
  priceNegotiable: z.boolean().optional().default(false),
  minPriceCent: z
    .number()
    .int('价格不合法')
    .nonnegative('价格不能为负')
    .max(MAX_PRICE_YUAN * 100, '价格超出上限')
    .nullable()
    .optional()
    .default(null),
  maxPriceCent: z
    .number()
    .int('价格不合法')
    .nonnegative('价格不能为负')
    .max(MAX_PRICE_YUAN * 100, '价格超出上限')
    .nullable()
    .optional()
    .default(null),
};

/** 面议与区间互斥；区间需 min <= max */
function normalizePriceFilter<
  T extends {
    priceNegotiable: boolean;
    minPriceCent: number | null;
    maxPriceCent: number | null;
  },
>(data: T): T {
  if (data.priceNegotiable) {
    return { ...data, minPriceCent: null, maxPriceCent: null };
  }
  let { minPriceCent, maxPriceCent } = data;
  if (
    minPriceCent != null &&
    maxPriceCent != null &&
    minPriceCent > maxPriceCent
  ) {
    [minPriceCent, maxPriceCent] = [maxPriceCent, minPriceCent];
  }
  return { ...data, minPriceCent, maxPriceCent };
}

export const resourcesSearchParamsSchema = z
  .object({
    query: searchQuerySchema.catch(''),
    sellingType: optionalFilterEnum(SECOND_HAND_SELLING_TYPES),
    postType: optionalFilterEnum(SECOND_HAND_POST_TYPES),
    negotiable: negotiableParam.catch(false),
    minPrice: optionalPriceYuanParam.catch(null),
    maxPrice: optionalPriceYuanParam.catch(null),
    secondHandPostId: z.preprocess((value) => {
      if (value === undefined || value === null || value === '') return null;
      const parsed = postIdSchema.safeParse(value);
      return parsed.success ? parsed.data : null;
    }, z.number().positive().nullable().catch(null)),
  })
  .transform((data) =>
    normalizePriceFilter({
      query: data.query,
      sellingType: data.sellingType,
      postType: data.postType,
      priceNegotiable: data.negotiable,
      minPriceCent: data.minPrice == null ? null : yuanToCent(data.minPrice),
      maxPriceCent: data.maxPrice == null ? null : yuanToCent(data.maxPrice),
      secondHandPostId: data.secondHandPostId,
    }),
  );

/** 无限滚动加载更多二手帖 */
export const fetchMoreSecondHandSchema = z
  .object({
    cursor: z.object({
      createTime: z.string().min(1, '游标不合法'),
      postId: postIdSchema,
    }),
    query: searchQuerySchema.catch(''),
    sellingType: optionalFilterEnum(SECOND_HAND_SELLING_TYPES),
    postType: optionalFilterEnum(SECOND_HAND_POST_TYPES),
    ...priceFilterFields,
  })
  .transform(normalizePriceFilter);

/** 站内发布二手帖：面议与价格互斥，价格按元输入、转分入库 */
// 输入的是一个对象
export const createSecondHandPostSchema = z
  .object({
    // 物品名称
    postItemName: z
      .string({ error: '物品名称至少需要2个字符' })
      .trim()
      .min(2, '物品名称至少需要2个字符')
      .max(30, '物品名称最多30个字符'),
    // 正文内容
    content: z
      .string({ error: '描述至少需要5个字符' })
      .trim()
      .min(5, '描述至少需要5个字符')
      .max(2000, '描述最多2000个字符'),
    // 出售/求购
    sellingType: z.enum(SECOND_HAND_SELLING_TYPES, { error: '请选择出售或求购' }),
    // 物品类型
    postType: z.enum(SECOND_HAND_POST_TYPES, { error: '请选择物品类型' }),
    // 面议/价格
    priceNegotiable: z.preprocess(
      (value) => value === true || value === 'true' || value === '1' || value === 'on',
      z.boolean(),
    ),
    // 价格
    priceYuan: optionalPriceYuanParam,
  })
  // 面议与价格互斥
  .refine((data) => data.priceNegotiable || data.priceYuan != null, {
    message: '请填写价格或选择面议',
    path: ['priceYuan'],
  })
  // 转换为数据库需要的格式
  .transform((data) => ({
    postItemName: data.postItemName,
    content: data.content,
    sellingType: data.sellingType,
    postType: data.postType,
    priceCent:
      data.priceNegotiable || data.priceYuan == null
        ? null
        : yuanToCent(data.priceYuan),
  }));

