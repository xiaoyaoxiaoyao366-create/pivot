/**
 * 从 QQ 群聊导出 JSON 中提取二手物品买卖帖子并入库。
 *
 * 用法：
 *   pnpm import:second-hand -- <json路径>            正式运行（写数据库）
 *   pnpm import:second-hand -- <json路径> --dry-run  只打印结果，不写数据库
 *
 * 流程：预过滤（丢系统消息/纯图片消息）
 *       -> 预处理去重（已入库 id / 批内重复 id / 同用户 24h 内相同正文）
 *       -> 批量 LLM 判断并抽取 -> 按 uin 补建 users -> 写入 second_hand_posts
 *
 * 管道本体在 app/lib/import-second-hand.ts，供 QCE 定时同步复用。
 */

import './load-env';
import fs from 'node:fs';
import pool from '../app/lib/db';
import { processExportData } from '../app/lib/import-second-hand';

const DRY_RUN = process.argv.includes('--dry-run');

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== '--dry-run' && a !== '--');
  const jsonPath = args[0];
  if (!jsonPath) {
    console.error('用法: pnpm import:second-hand -- <json路径>');
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  await processExportData(data, { dryRun: DRY_RUN });
}

main()
  .catch((error) => {
    console.error('脚本执行失败：', error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
