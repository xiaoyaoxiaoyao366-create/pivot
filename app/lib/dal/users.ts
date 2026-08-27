import pool from '@/app/lib/db';
import type { User } from '@/app/lib/types';

export async function getUserInfo(username: string): Promise<User | null> {
  try {
    const [result] = await pool.query(
      'SELECT user_qq_number,sno,nickname,avatar,phone,user_group,create_time from users where username = ? limit 1',
      [username],
    );
    const users = result as User[];
    return users[0] ?? null;
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取用户信息！');
  }
}

export async function getNickname(username: string): Promise<string> {
  const user = await getUserInfo(username);
  return user?.nickname ?? username;
}
