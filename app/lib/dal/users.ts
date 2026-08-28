import pool from '@/app/lib/db';
import type { RowDataPacket } from 'mysql2';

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
