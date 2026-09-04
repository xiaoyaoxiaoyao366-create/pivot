import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { isUserBanned } from '@/app/lib/dal';

const SECRET_KEY = new TextEncoder().encode(process.env.JWT_SECRET);
const TOKEN_NAME = 'session-token';

// 需要登录才能访问的路径前缀
const PROTECTED_PATHS = ['/mainpage/campuswall/create'];

// 公开路径（不需要登录）
const PUBLIC_PATHS = ['/login', '/register', '/api'];


// session中存的几种状态类别
type Session = 'ok' | 'banned' | 'invalid';

// 同来清空cookie中的token
function clearCookie(response: NextResponse) {
  response.cookies.delete(TOKEN_NAME);
  return response;
}
// 回到登录页的函数，如果传入了callbackPath就会在searchParams中设置
function redirectToLogin(req: NextRequest, callbackPath?: string) {
  const loginUrl = new URL('/login', req.url);
  if (callbackPath) loginUrl.searchParams.set('callbackUrl', callbackPath);
  // 跳转和清cookie是同一趟响应
  return clearCookie(NextResponse.redirect(loginUrl));
}

/** JWT 无效 → invalid；封号或用户不存在 → banned；否则 ok */
async function readSession(token: string): Promise<Session> {
  let userId: number;
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY, { clockTolerance: 60 });
    userId = Number(payload.userId);
  } catch {
    return 'invalid';
  }
  if (!userId) return 'invalid';
  const banned = await isUserBanned(userId);
  return banned === false ? 'ok' : 'banned';
}
// 中间件函数本体
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(TOKEN_NAME)?.value;
  // 登录和注册页面都会绑定isAuthPage
  const isAuthPage =
    pathname.startsWith('/login') || pathname.startsWith('/register');
  const isPublic = PUBLIC_PATHS.some((path) => pathname.startsWith(path));
  const isProtected = PROTECTED_PATHS.some((path) => pathname.startsWith(path));

  // 如果是登录或者注册页
  if (isAuthPage) {
    // 没有token，就直接跳过中间件
    if (!token) return NextResponse.next();
    // 有token，就读取session
    const session = await readSession(token);
    // session读取通过了，就把想要访问登录注册的用户放到主页面
    if (session === 'ok') {
      return NextResponse.redirect(new URL('/mainpage', req.url));
    }
    // session没通过，就直接清空cookie
    return clearCookie(NextResponse.next());
  }
  // 不是登录或者注册页的其他页
  if (token) {
    const session = await readSession(token);
    // session读取通过了就直接放行
    if (session === 'ok') return NextResponse.next();
    // 被封号了就直接回到登录页，不需要返回链接
    if (session === 'banned') return redirectToLogin(req);
    // 没有token无效就带返回链接回到登录页
    if (isProtected) return redirectToLogin(req, pathname);
    return clearCookie(NextResponse.next());
  }

  // 下面是没有token的情况
  if (isPublic) return NextResponse.next();

  if (isProtected) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

// 配置中间件匹配规则
export const config = {
  matcher: [
    /*
     * 匹配所有路径，除了：
     * - api (API 路由)
     * - _next/static (静态文件)
     * - _next/image (图片优化)
     * - favicon.ico (网站图标)
     * - 静态资源文件
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.).*)',
  ],
};
