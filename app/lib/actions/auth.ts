'use server';

import pool from '@/app/lib/db';
import bcrypt from 'bcryptjs';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  createToken,
  setSessionCookie,
  clearSessionCookie,
  getCurrentUserJWTPid,
} from '@/auth';
import { fetchUserById, isUsernameTaken, updateUsername, updateNickname, isUserBanned } from '@/app/lib/dal';
import type { ActionResult, UserDB } from '@/app/lib/types';
import {
  changeNicknameSchema,
  changeUsernameSchema,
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
    // 接着查看当前账号是否被封号
    if (Number(users[0].is_banned) === 1) {
      return '账号已被封禁！';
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

/** 更改当前登录用户的源枢号（username） */
export async function changeUsername(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await getCurrentUserJWTPid();
  if (!userId) {
    return { success: false, message: '请先登录后再更改源枢号' };
  }

  const parsed = changeUsernameSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '用户名不合法！'),
    };
  }

  const { username } = parsed.data;

  try {
    const current = await fetchUserById(userId);
    if (!current) {
      return { success: false, message: '账号不存在，请重新登录后再试' };
    }

    // 与当前用户名相同：允许 no-op，直接视为成功
    if (current.username === username) {
      return { success: true, message: '源枢号未变更' };
    }

    if (await isUsernameTaken(username, userId)) {
      return { success: false, message: '该源枢号已被占用' };
    }

    const updated = await updateUsername(userId, username);
    if (!updated) {
      return { success: false, message: '更改失败，请稍后再试' };
    }

    // JWT 仅存 userId，无需重写 cookie；刷新布局侧用户展示
    revalidatePath('/mainpage', 'layout');
    return { success: true, message: '源枢号已更新' };
  } catch (error) {
    console.error('更改用户名错误', error);
    return { success: false, message: '更改失败，请稍后再试' };
  }
}

/** 更改当前登录用户的昵称 */
export async function changeNickname(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const userId = await getCurrentUserJWTPid();
  if (!userId) {
    return { success: false, message: '请先登录后再更改昵称' };
  }

  const parsed = changeNicknameSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '昵称不合法！'),
    };
  }

  const { nickname } = parsed.data;

  try {
    const current = await fetchUserById(userId);
    if (!current) {
      return { success: false, message: '账号不存在，请重新登录后再试' };
    }

    if (current.nickname === nickname) {
      return { success: true, message: '昵称未变更' };
    }

    const updated = await updateNickname(userId, nickname);
    if (!updated) {
      return { success: false, message: '更改失败，请稍后再试' };
    }

    revalidatePath('/mainpage', 'layout');
    return { success: true, message: '昵称已更新' };
  } catch (error) {
    console.error('更改昵称错误', error);
    return { success: false, message: '更改失败，请稍后再试' };
  }
}
