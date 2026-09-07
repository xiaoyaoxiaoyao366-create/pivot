import pool from '@/app/lib/db';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import type { User, UserManageRow } from '@/app/lib/types/user';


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
// 通过用户id来查询是否被封禁，数据库中找不到用户id返回null，否则返回true:被封禁和false:没有被封禁
export async function isUserBanned(userId: number): Promise<boolean | null> {
  // 尝试查询当前用户在数据库中的is_banned，作为写操作的第二道闸
  if (!userId) return null;
  // 用于直接声明数据库查询结果的格式
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT is_banned FROM users WHERE id = ? LIMIT 1',
    [userId],
  );
  const row = rows[0] as { is_banned: number } | undefined;
  if (!row) return null;
  return Number(row.is_banned) === 1;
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

export async function updateUserQQNumber(
  userId: number,
  userQQNumber: string | null,
): Promise<boolean> {
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE users SET user_qq_number = ? WHERE id = ?',
      [userQQNumber, userId],
    );
    return result.affectedRows === 1;
  } catch (error) {
    console.error('数据库错误：', error);
    throw error;
  }
}

/** 更新头像路径，成功返回 true */
export async function updateAvatar(
  userId: number,
  avatar: string,
): Promise<boolean> {
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE users SET avatar = ? WHERE id = ?',
      [avatar, userId],
    );
    return result.affectedRows === 1;
  } catch (error) {
    console.error('数据库错误：', error);
    throw error;
  }
}

/** 查询用户，成功返回用户数组 */
export async function fetchUsers(query: string): Promise<UserManageRow[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, username, sno, nickname, avatar, phone, user_group, is_banned, create_time
      FROM users
      WHERE username LIKE ? OR sno LIKE ? OR nickname LIKE ? OR phone LIKE ? OR user_group LIKE ? OR create_time LIKE ?`,
      [`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`],
    );
    return rows as UserManageRow[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw error;
  }
}

/** 更新封号状态 */
export async function updateUserBanned(
  userId: number,
  banned: boolean,
): Promise<boolean> {
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE users SET is_banned = ? WHERE id = ?',
      [banned ? 1 : 0, userId],
    );
    return result.affectedRows === 1;
  } catch (error) {
    console.error('数据库错误：', error);
    throw error;
  }
}