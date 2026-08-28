import pool from '@/app/lib/db';
import type { RowDataPacket } from 'mysql2';
import type { User } from '@/app/lib/types/user';

// 按用户名查询用户公开信息（显式列出字段，绝不带出 id / password）
export async function fetchUserByUsername(username: string): Promise<User | null> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT user_qq_number, username, sno, nickname, avatar, phone, user_group, create_time
       FROM users WHERE username = ?`,
      [username],
    );
    return (rows[0] as User | undefined) ?? null;
  } catch (error) {
    console.error('数据库错误：', error);
    return null;
  }
}

export async function fetchUserGroup(username: string): Promise<string | null> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT user_group AS userGroup FROM users WHERE username = ?',
      [username],
    );
    return (rows[0]?.userGroup as string | undefined) ?? null;
  } catch (error) {
    console.error('数据库错误：', error);
    return null;
  }
}
