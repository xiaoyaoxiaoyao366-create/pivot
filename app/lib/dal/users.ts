import pool from '@/app/lib/db';
import type { RowDataPacket } from 'mysql2';
import type { User } from '@/app/lib/types/user';

// 按用户 id 查询用户公开信息（显式列出字段，绝不带出 password）
export async function fetchUserById(userId: number): Promise<User | null> {
  if (!userId) return null;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT user_qq_number, username, sno, nickname, avatar, phone, user_group, create_time
       FROM users WHERE id = ?`,
      [userId],
    );
    return (rows[0] as User | undefined) ?? null;
  } catch (error) {
    console.error('数据库错误：', error);
    return null;
  }
}

