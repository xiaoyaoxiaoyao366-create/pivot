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

  return date.toLocaleDateString("zh-CN", {
    month: "numeric",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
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

/** 校园墙列表展示用：昵称兜底 + 未登录时隐藏 QQ */
export function mapPostCardForClient<T extends {
  authorNickname: string | null;
  authorUsername: string;
  authorQQNumber: string | number;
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
    authorQQNumber: isLoggedIn ? post.authorQQNumber : '',
  };
}