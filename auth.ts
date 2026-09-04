'use server'

import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { fetchUserById, getIsBannedByUserId } from '@/app/lib/dal';
const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET
)

const TOKEN_NAME = 'session-token';
// Token有效期为7天
const MAX_AGE = 60 * 60 * 24 * 7;

// 定义JWT载荷的结构
export interface JWTPayload {
  // 用户在 users 表中的主键 id
  userId: number;
  // 过期时间
  exp?: number;
}
// 创建jwt
export async function createToken(payload: Omit<JWTPayload, 'exp'>): Promise<string> {
  // 使用 jose 构建一个新的签名 JWT
  return new SignJWT(payload)
    // 设置保护头，指定签名算法为HS256
    .setProtectedHeader({ alg: 'HS256' })
    // 设置签发时间
    .setIssuedAt()
    // 设置过期时间
    .setExpirationTime(`${MAX_AGE}s`)
    // 使用密钥进行签名
    .sign(SECRET_KEY);
}
// 验证JWT，成功返回解析出来的载荷，验证失败返回null
export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY, {
      clockTolerance: 60,
    });
    // 将验证的结果强制转换成JWTPayload返回
    return payload as unknown as JWTPayload;
  } catch {
    return null
  }
}
// 设置会话Cookie的函数，将Token写入浏览器
export async function setSessionCookie(token: string): Promise<void> {
  // 获取cookieStore
  const cookieStore = await cookies();
  cookieStore.set(TOKEN_NAME, token, {
    // 禁止通过客户端读取更安全
    httpOnly: true,
    // 如果在生产环境中，就把secure设置成true
    secure: process.env.NODE_ENV === 'production',
    // 同站请求才携带该cookie
    sameSite: 'lax',
    maxAge: MAX_AGE,
    // 对整个站点都生效
    path: '/'
  })
}
// 清空Cookie的函数，用来登出
export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  // 删除名为TOKEN_NAME的cookie
  cookieStore.delete(TOKEN_NAME)
}
// 获取当前用户信息,如果验证成功就返回JWT载荷
export async function getCurrentUserJWTP(): Promise<JWTPayload | null> {
  // 获取 Cookie 存储实例
  const cookieStore = await cookies();
  // 获取会话 Cookie 的值
  const token = cookieStore.get(TOKEN_NAME)?.value;
  if (!token) return null;
  return verifyToken(token)
}
// 获取当前用户 id 的函数，直接返回 JWT 载荷中的 userId
export async function getCurrentUserJWTPid(): Promise<number | null> {
  const user = await getCurrentUserJWTP();
  return user?.userId ?? null;
}
// 获取当前账号的函数，直接返回用户名（JWT 只存 userId，需查库换算）
export async function getCurrentUserJWTPname(): Promise<string | null> {
  const user = await getCurrentUserJWTP();
  if (!user) return null;
  const userinfo = await fetchUserById(user.userId);
  return userinfo?.username ?? null;
}
// 需要登录，未登录或者被封号就跳转到登录页或者传入的页面，已登录就返回用户信息
export async function requireAuth(redirectTo?: string): Promise<JWTPayload> {
  const user = await getCurrentUserJWTP();
  // 用户不存在，踢回传入的那个页面，如果没有传入页面，就踢到登录页面
  if (!user) {
    redirect(`/login${redirectTo ? `?callbackUrl=${encodeURIComponent(redirectTo)}` : ''}`)
  }
  const isBanned = await getIsBannedByUserId(user.userId)
  if (isBanned !== false) {
    await clearSessionCookie()
    redirect(`/login${redirectTo ? `?callbackUrl=${encodeURIComponent(redirectTo)}` : ''}`)
  }
  return user
}