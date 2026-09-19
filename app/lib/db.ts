import mysql from 'mysql2/promise';

/**
 * MySQL 连接池。
 *
 * 部署到 Vercel 后，函数跑在境外机房，数据库在阿里云杭州，中间要跨公网。
 * 跨境链路偶尔丢包，表现就是「间歇性连不上」（connect ETIMEDOUT），
 * 而不是稳定报同一个错——这类问题靠改配置无法根治，只能缓解。
 *
 * 下面每个参数都是针对这种情况调的，逐条看注释即可。
 */
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT),

  // Vercel 运行时是 UTC，mysql2 默认按本机时区格式化 Date，
  // 不锁定就会让所有 DATETIME 整体偏 8 小时
  timezone: '+08:00',

  // Serverless 每个函数实例各建一个连接池，
  // 默认 10 条并发容易把 RDS 的 max_connections 打满
  connectionLimit: 3,

  // 跨境握手慢，默认 10 秒有时不够，放宽到 20 秒
  connectTimeout: 20_000,

  // 开 TCP 保活：让空闲连接定期发心跳，避免被中间的 NAT / 防火墙
  // 悄悄掐断（掐断后下一次查询就会直接报错）
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,

  // 实例被回收前先释放空闲连接，减少 RDS 侧的连接堆积
  maxIdle: 2,
  idleTimeout: 60_000,
});

/**
 * 判断是不是「网络抖动」类错误。
 * 这类错误重试一次通常就能成功；而 SQL 语法错、权限错重试多少次都没用，
 * 所以必须区分开，只对前者重试。
 */
function isTransientNetworkError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return (
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'ECONNREFUSED' ||
    code === 'EPIPE' ||
    code === 'PROTOCOL_CONNECTION_LOST'
  );
}

/** 失败且属于网络抖动时，重试一次 */
async function retryOnce<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!isTransientNetworkError(error)) throw error;
    return await run();
  }
}

/**
 * 在连接池上统一包一层重试。
 *
 * 这样 7 个文件里 33 处数据库调用（含事务用的 getConnection）都不用改，
 * 一处生效全局受益。原始方法先 bind 保存下来，再覆盖同名属性。
 */
const rawQuery = pool.query.bind(pool);
const rawGetConnection = pool.getConnection.bind(pool);

pool.query = ((...args: unknown[]) =>
  retryOnce(() =>
    (rawQuery as (...innerArgs: unknown[]) => Promise<unknown>)(...args),
  )) as unknown as typeof pool.query;

pool.getConnection = (() =>
  retryOnce(() => rawGetConnection())) as typeof pool.getConnection;

export default pool;
