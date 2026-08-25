import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const SECRET_KEY = new TextEncoder().encode(process.env.JWT_SECRET);
const TOKEN_NAME = 'session-token';

// 需要登录才能访问的路径前缀
const PROTECTED_PATHS = ['/mainpage'];

// 公开路径（不需要登录）
const PUBLIC_PATHS = ['/login', '/register', '/api'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. 检查是否是公开路径
  if (PUBLIC_PATHS.some(path => pathname.startsWith(path))) {
    // 如果用户在已经有token的情况下还要访问login，就把他放到mainpage
    if (pathname.startsWith('/login') || pathname.startsWith('/register')) {
      const token = req.cookies.get(TOKEN_NAME)?.value;
      if (token) {
        try {
          jwtVerify(token, SECRET_KEY, { clockTolerance: 60 });
          return NextResponse.redirect(new URL('/mainpage', req.url))
        } catch {
          // token无效，就继续访问
        }
      }
    }
    // 必须要返回一个NextResponse对象
    return NextResponse.next();
  }
  // 2. 检查是否是受保护路径
  const isProtected = PROTECTED_PATHS.some(path => pathname.startsWith(path));
  if (!isProtected) {
    return NextResponse.next();
  }

  // 3. 获取并验证 token
  const token = req.cookies.get(TOKEN_NAME)?.value;
  console.log(token)

  if (!token) {
    // 没有 token，重定向到登录页，并带上 callbackUrl
    const loginUrl = new URL('/login', req.url);
    // 将searchParams设置为当前路径，只有URL对象才能设置searchParams
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    // 验证 token 是否有效
    await jwtVerify(token, SECRET_KEY, { clockTolerance: 60 });
    // 下面表示直接放行，就像普通中间件的next()函数一样
    return NextResponse.next();
  } catch (error) {
    // token 无效或过期，清除 cookie 并重定向
    console.error('JWT验证失败！', error)
    const response = NextResponse.redirect(new URL('/login', req.url));
    response.cookies.delete(TOKEN_NAME);
    return response;
  }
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