/**
 * 同步群白名单的数据访问层（只跟数据库打交道，不做权限校验）。
 *
 * 表 qce_sync_groups 存的是管理员勾选的「定时同步要拉哪些群」。
 * 页面点保存走 replaceSyncGroups；定时同步读白名单走 fetchSyncGroups。
 */
import pool from '@/app/lib/db';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface QceSyncGroup {
  groupCode: string;
  groupName: string;
}

/**
 * 读出当前白名单。
 * 表还不存在（没跑过迁移脚本）→ 返回 null，调用方会改去看环境变量。
 * 表在但一行都没有 → 返回空数组。定时同步把这两种都当成「还没配」，继续看环境变量；
 * 环境变量也空，才拉全部群。
 */
export async function fetchSyncGroups(): Promise<QceSyncGroup[] | null> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT group_code AS groupCode, group_name AS groupName FROM qce_sync_groups ORDER BY create_time',
    );
    return rows as QceSyncGroup[];
  } catch (error: any) {
    if (error?.code === 'ER_NO_SUCH_TABLE') return null;
    throw error;
  }
}

/**
 * 整表替换白名单：先清空再插入。
 * 传入空数组 = 把表清空。定时同步看到空表会当成「还没配」，接着看环境变量，
 * 再不行就拉全部群。管理页「全选」保存时就是存空数组，意思是不限制群。
 */
export async function replaceSyncGroups(groups: QceSyncGroup[]): Promise<void> {
  await pool.query('DELETE FROM qce_sync_groups');
  if (groups.length === 0) return;
  const values = groups.map(() => '(?, ?)').join(', ');
  const params = groups.flatMap((g) => [g.groupCode, g.groupName]);
  await pool.query<ResultSetHeader>(
    `INSERT INTO qce_sync_groups (group_code, group_name) VALUES ${values}`,
    params,
  );
}
