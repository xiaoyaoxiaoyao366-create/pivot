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

// 按用户名查询用户 id，供 post_cards.author_id / post_comments.user_id 外键写入使用
export async function fetchUserIdByUsername(username: string): Promise<number | null> {
  if (!username) return null;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM users WHERE username = ? LIMIT 1',
      [username],
    );
    const row = rows[0] as { id: number } | undefined;
    return row?.id ?? null;
  } catch (error) {
    console.error('数据库错误：', error);
    return null;
  }
}

