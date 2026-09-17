export function formatPostTime(value: Date | string) {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";

  const diff = Date.now() - date.getTime();
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return "刚刚";
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`;
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`;
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`;

  // 超过一周：与校园墙同风格，绝对时间精确到分钟
  return date.toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function displayCount(value: number) {
  if (value >= 10_000) return `${(value / 10_000).toFixed(1).replace(/\.0$/, "")}万`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

export function toDate(value: Date | string) {
  return value instanceof Date ? value : new Date(value);
}

/**
 * imgs_url → 图片路径数组；非法/空值兜底 []。
 * 注意入参有两种形态：DB 的 JSON 列经 mysql2 已解析成数组；
 * 表单预览等处传入的仍是 JSON 字符串，这里统一兼容。
 */
export function parseImgsUrl(imgsUrl: unknown): string[] {
  if (!imgsUrl) return [];
  // 定义一个变量：用来存放编码后的图片路径数组
  let parsed: unknown = imgsUrl;
  // 如果传入的是字符串，就解析为数组
  if (typeof imgsUrl === 'string') {
    try {
      parsed = JSON.parse(imgsUrl);
    } catch {
      return [];
    }
  }
  // 将解析好的数组过滤非法值并且返回
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

function mapAuthorForClient<T extends {
  authorNickname: string | null;
  authorUsername: string | null;
  authorQQNumber: string | number | null;
}>(
  post: T,
  isLoggedIn: boolean,
): Omit<T, 'authorNickname' | 'authorQQNumber'> & {
  authorNickname: string;
  hasAuthorQQ: boolean;
  authorQQNumber: string | number;
} {
  return {
    ...post,
    authorNickname: post.authorNickname || post.authorUsername || '未知用户',
    hasAuthorQQ: Boolean(post.authorQQNumber && String(post.authorQQNumber).trim()),
    authorQQNumber: isLoggedIn && post.authorQQNumber ? post.authorQQNumber : '',
  };
}

/** 校园墙列表展示用：昵称兜底 + 未登录时隐藏 QQ */
export function mapPostCardForClient<T extends {
  authorNickname: string | null;
  authorUsername: string;
  authorQQNumber: string | number;
}>(post: T, isLoggedIn: boolean) {
  return mapAuthorForClient(post, isLoggedIn);
}

/** price_cent → 展示文案；null 为面议 */
export function formatPriceCent(priceCent: number | null | undefined): string {
  if (priceCent == null) return '面议';
  const yuan = priceCent / 100;
  if (Number.isInteger(yuan)) return `¥${yuan}`;
  return `¥${yuan.toFixed(2)}`;
}

/** 二手列表展示用：昵称兜底 + 未登录时隐藏 QQ */
export function mapSecondHandForClient<T extends {
  authorNickname: string | null;
  authorUsername: string | null;
  authorQQNumber: string | number | null;
}>(post: T, isLoggedIn: boolean) {
  return mapAuthorForClient(post, isLoggedIn);
}