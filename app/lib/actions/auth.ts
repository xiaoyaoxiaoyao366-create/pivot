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
import {
  firstIssueMessage,
  formValues,
  loginSchema,
  registerSchema,
} from '@/app/lib/validations';

export async function register(
  _prevState: string | undefined,
  formData: FormData,
) {
  const parsed = registerSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return firstIssueMessage(parsed.error, '用户名或密码不合法！');
  }

  const { username, firstPassword, redirectTo } = parsed.data;

  try {
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE username = ? LIMIT 1',
      [username],
    );
    const users = rows as UserDB[];
    if (users.length === 1) {
      return '账号已注册！';
    }

    const create_time = new Date();
    const passwordDB = await bcrypt.hash(firstPassword, 10);

    const [result] = await pool.query(
      "INSERT INTO users (username, password, user_group, create_time) VALUES (?, ?, 'normal', ?)",
      [username, passwordDB, create_time],
    );

    const insertResult = result as ResultSetHeader;
    if (insertResult.affectedRows === 1) {
      const token = await createToken({ userId: insertResult.insertId });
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
  const parsed = loginSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return firstIssueMessage(parsed.error, '用户名或密码不合法！');
  }

  const { username, password, redirectTo } = parsed.data;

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

    const token = await createToken({ userId: users[0].id });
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
