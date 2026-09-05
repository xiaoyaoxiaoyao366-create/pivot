'use server';

import { revalidatePath } from 'next/cache';
import { requireAuth } from '@/auth';
import { fetchUserById, updateUserBanned } from '@/app/lib/dal';
import {
  firstIssueMessage,
  formValues,
  setUserBannedSchema,
} from '@/app/lib/validations';
import type { ActionResult } from '@/app/lib/types';

/** 管理员封号 / 解封 */
export async function setUserBanned(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  // 检查是否为管理员
  const actor = await requireAuth();
  const actorInfo = await fetchUserById(actor.userId);
  if (actorInfo?.user_group !== 'admin') {
    return { success: false, message: '没有封号权限' };
  }

  // 验证参数
  const parsed = setUserBannedSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '封号失败'),
    };
  }

  // 检查是否为自己
  if (parsed.data.userId === actor.userId) {
    return { success: false, message: '不能封自己的账号' };
  }

  // 获取目标用户
  const target = await fetchUserById(parsed.data.userId);
  if (!target) {
    return { success: false, message: '用户不存在' };
  }
  // 检查是否为管理员
  if (target.user_group === 'admin') {
    return { success: false, message: '不能封禁管理员' };
  }

  try {
    const ok = await updateUserBanned(parsed.data.userId, parsed.data.banned);
    if (!ok) {
      return { success: false, message: parsed.data.banned ? '封号失败' : '解封失败' };
    }
    // 重新验证目标用户
    revalidatePath('/mainpage/management');
    return {
      success: true,
      message: parsed.data.banned ? '已封号' : '已解封',
    };
  } catch (error) {
    console.error('封号错误', error);
    return { success: false, message: '封号失败' };
  }
}
