import pool from '@/app/lib/db';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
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

/** 用户名是否已被占用（excludeUserId 用于改名时排除自己） */
export async function isUsernameTaken(
  username: string,
  excludeUserId?: number,
): Promise<boolean> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      excludeUserId != null
        ? 'SELECT id FROM users WHERE username = ? AND id != ? LIMIT 1'
        : 'SELECT id FROM users WHERE username = ? LIMIT 1',
      excludeUserId != null ? [username, excludeUserId] : [username],
    );
    return rows.length > 0;
  } catch (error) {
    console.error('数据库错误：', error);
    throw error;
  }
}

/** 更新用户名，成功返回 true */
export async function updateUsername(
  userId: number,
  username: string,
): Promise<boolean> {
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE users SET username = ? WHERE id = ?',
      [username, userId],
    );
    return result.affectedRows === 1;
  } catch (error) {
    console.error('数据库错误：', error);
    throw error;
  }
}

/** 更新昵称，成功返回 true */
export async function updateNickname(
  userId: number,
  nickname: string,
): Promise<boolean> {
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE users SET nickname = ? WHERE id = ?',
      [nickname, userId],
    );
    return result.affectedRows === 1;
  } catch (error) {
    console.error('数据库错误：', error);
    throw error;
  }
}

