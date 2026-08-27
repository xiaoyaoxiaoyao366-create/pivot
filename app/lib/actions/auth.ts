'use server';

import pool from '@/app/lib/db';
import bcrypt from 'bcryptjs';
import { ResultSetHeader } from 'mysql2';
import { redirect } from 'next/navigation';
import {
  createToken,
  setSessionCookie,
  clearSessionCookie,
} from '@/auth';
import type { UserDB } from '@/app/lib/types';

export async function register(
  _prevState: string | undefined,
  formData: FormData,
) {
  const username = formData.get('username') as string;
  const firstPassword = formData.get('firstPassword') as string;
  const secondPassword = formData.get('secondPassword') as string;
  const redirectTo = (formData.get('redirectTo') as string) || '/mainpage';

  try {
    if (!username || !firstPassword) {
      return '用户名或密码不合法！';
    }

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE username = ? LIMIT 1',
      [username],
    );
    const users = rows as UserDB[];
    if (users.length === 1) {
      return '账号已注册！';
    }

    if (firstPassword != secondPassword) {
      return '两次输入的密码不同！';
    }

    const create_time = new Date();
    const passwordDB = await bcrypt.hash(firstPassword, 10);

    const [result] = await pool.query(
      "INSERT INTO users (username, password, user_group, create_time) VALUES (?, ?, 'normal', ?)",
      [username, passwordDB, create_time],
    );

    const insertResult = result as ResultSetHeader;
    if (insertResult.affectedRows === 1) {
      const token = await createToken({ username });
      await setSessionCookie(token);
    }

    redirect(redirectTo);
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') {
      throw error;
    }
    console.log('注册错误', error);
    return '注册失败，请稍后再试';
  }
}

export async function login(
  _prevState: string | undefined,
  formData: FormData,
) {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;
  const redirectTo = (formData.get('redirectTo') as string) || '/mainpage';

  try {
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE username = ? LIMIT 1',
      [username],
    );
    const users = rows as UserDB[];
    if (users.length === 0) {
      return '用户不存在！';
    }

    const bcryptIsValid = await bcrypt.compare(password, users[0].password);
    if (password != users[0].password && !bcryptIsValid) {
      return '账号或密码错误！';
    }

    const token = await createToken({ username });
    await setSessionCookie(token);
    redirect(redirectTo);
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') {
      throw error;
    }
    console.log('登录错误', error);
    return '登录失败，请稍后再试';
  }
}

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect('/');
}
