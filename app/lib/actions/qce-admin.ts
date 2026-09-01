'use server';

/**
 * 管理页「项目管理」用的服务端动作（Server Action：页面点按钮时在服务器上跑的函数）。
 * 真正读写白名单表走下面的数据访问层（dal/qce-sync-groups），这里只做权限和参数校验。
 * 拉群列表、立刻同步，则转给 qce-client / qce-ingest。
 */
import { z } from 'zod';
import { requireAuth } from '@/auth';
import { fetchUserById, fetchSyncGroups, replaceSyncGroups } from '@/app/lib/dal';
import type { QceSyncGroup } from '@/app/lib/dal';
import { fetchAllGroups } from '@/app/lib/qce-client';
import type { QceGroup } from '@/app/lib/qce-client';
import type { ActionResult } from '@/app/lib/types';
import { runQceSyncNow, getQceSyncStatus } from '@/app/lib/qce-ingest';
import type { QceLastSync } from '@/app/lib/qce-ingest';

export type { QceLastSync };

/** 管理员校验：未登录跳登录页；登录了但不是 admin，返回 null，调用方据此回「没有权限」。 */
async function requireAdmin() {
  const user = await requireAuth();
  const userinfo = await fetchUserById(user.userId);
  return userinfo?.user_group === 'admin' ? user : null;
}

export interface QceGroupsForAdmin {
  success: boolean;
  message: string;
  /** 机器人加过的全部群，给页面列出勾选。 */
  groups: QceGroup[];
  /**
   * 当前白名单（管理员勾选后保存到数据库的那些群）。
   * null = 白名单表还不存在（没跑过迁移）；[] = 表在但一行都没有。
   * 页面把 null 当成「全选」来展示。定时同步这边：表不存在和表空都当「还没配」，
   * 会继续看环境变量，再不行就拉全部群。
   */
  selected: QceSyncGroup[] | null;
  running: boolean;
  last: QceLastSync | null;
}

export async function fetchQceGroupsForAdmin(): Promise<QceGroupsForAdmin> {
  if (!(await requireAdmin())) {
    return { success: false, message: '没有权限', groups: [], selected: null, running: false, last: null };
  }
  try {
    const groups = await fetchAllGroups();
    const selected = await fetchSyncGroups();
    const status = getQceSyncStatus();
    return { success: true, message: '', groups, selected, ...status };
  } catch (error) {
    console.error('拉取 QCE 群列表失败：', error);
    const status = getQceSyncStatus();
    return { success: false, message: 'QCE 不在线或连接失败', groups: [], selected: null, ...status };
  }
}

const saveSchema = z.object({
  groups: z.array(
    z.object({
      groupCode: z.string().regex(/^\d+$/, '群号必须是数字'),
      groupName: z.string().max(255),
    }),
  ),
});

export async function saveQceSyncGroups(groups: QceSyncGroup[]): Promise<ActionResult> {
  if (!(await requireAdmin())) {
    return { success: false, message: '没有权限' };
  }
  const parsed = saveSchema.safeParse({ groups });
  if (!parsed.success) {
    return { success: false, message: '群号格式不合法' };
  }
  try {
    await replaceSyncGroups(parsed.data.groups);
    return { success: true, message: '已保存，下一轮拉取生效' };
  } catch (error: any) {
    if (error?.code === 'ER_NO_SUCH_TABLE') {
      return { success: false, message: '数据表不存在，请先运行 pnpm migrate:qce-sync-groups' };
    }
    console.error('保存同步群失败：', error);
    return { success: false, message: '保存失败，请稍后重试' };
  }
}

/**
 * 管理员手动触发一轮增量拉取。
 * 用的是数据库里已经保存的白名单，页面上没点「保存」的勾选不生效。
 */
export async function triggerQceSyncNow(): Promise<ActionResult> {
  if (!(await requireAdmin())) {
    return { success: false, message: '没有权限' };
  }
  const result = await runQceSyncNow();
  return { success: result.ok, message: result.message };
}

/** 管理页每隔几秒来问：上一轮拉完了没有、摘要是什么。和定时任务写的是同一份状态文件。 */
export async function fetchQceLastSync(): Promise<{ running: boolean; last: QceLastSync | null }> {
  if (!(await requireAdmin())) {
    return { running: false, last: null };
  }
  return getQceSyncStatus();
}
