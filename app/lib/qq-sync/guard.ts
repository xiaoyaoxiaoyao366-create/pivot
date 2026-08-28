import { getCurrentUserJWTP } from '@/auth';
import { fetchUserById } from '@/app/lib/dal/users';

/**
 * API 路由用的管理员守卫：不跳转，直接返回 JSON 结果。
 * requireAuth 会 redirect，不适合纯接口。
 */
export async function requireAdminApi(): Promise<
  { ok: true } | { ok: false; status: 401 | 403; message: string }
> {
  const user = await getCurrentUserJWTP();
  if (!user) {
    return { ok: false, status: 401, message: '请先登录' };
  }
  const userinfo = await fetchUserById(user.userId);
  if (userinfo?.user_group !== 'admin') {
    return { ok: false, status: 403, message: '需要管理员权限' };
  }
  return { ok: true };
}
