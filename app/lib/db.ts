import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT),
  // 1. Vercel 运行时是 UTC，mysql2 默认按本机时区格式化 Date，
  //    不锁定就会让所有 DATETIME 整体偏 8 小时
  timezone: '+08:00',
  // 2. Serverless 每个函数实例各建一个连接池，
  //    默认 10 条并发容易把 RDS 的 max_connections 打满
  connectionLimit: 3,
});

export default pool;