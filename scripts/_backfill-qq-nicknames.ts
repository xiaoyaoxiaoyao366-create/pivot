/**
 * 一次性脚本：按同步群的成员列表，把已经入库用户的占位昵称改成真名。
 *
 * 占位昵称 = 导入时还不知道真名、先写成 qq_123456 的那种。
 * 真名优先用群名片，没有再用 QQ 昵称。
 * 不拉群消息、不跑大模型。正常定时同步每一轮也会做同样的事，这个脚本只是单独补跑。
 *
 * 怎么跑：npx tsx scripts/_backfill-qq-nicknames.ts
 * 会写数据库：只改已有用户的占位昵称，不新建账号、不插二手帖。
 */
import './load-env';
import pool from '../app/lib/db';
import { fetchSyncGroups } from '../app/lib/dal/qce-sync-groups';
import { fetchAllGroups, fetchGroupMembers, memberDisplayName } from '../app/lib/qce-client';
import { fillPlaceholderNickname } from '../app/lib/import-second-hand';

async function targets() {
  const fromDb = await fetchSyncGroups();
  if (fromDb !== null && fromDb.length > 0) {
    return fromDb.map((g) => g.groupCode);
  }
  const fromEnv = (process.env.QCE_SYNC_GROUPS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (fromEnv.length > 0) return fromEnv;
  return (await fetchAllGroups()).map((g) => String(g.groupCode));
}

async function main() {
  let updated = 0;
  const groups = await targets();
  console.log(`回填群 ${groups.length} 个`);
  for (const groupCode of groups) {
    const members = await fetchGroupMembers(groupCode);
    console.log(`  ${groupCode}：${members.length} 名成员`);
    for (const m of members) {
      const rec = m as { uin?: string | number; memberUin?: string | number };
      const uin = String(rec.uin ?? rec.memberUin ?? '');
      const name = memberDisplayName(m);
      if (uin && name) updated += await fillPlaceholderNickname(uin, name);
    }
  }
  console.log(`更新 ${updated} 个用户`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
