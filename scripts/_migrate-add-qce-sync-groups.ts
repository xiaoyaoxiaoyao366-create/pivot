/**
 * 一次性迁移：建同步群白名单表 qce_sync_groups。
 *
 * 这张表存管理员在「项目管理」页勾选的群。定时同步优先读这张表，
 * 决定去 qq-chat-exporter（从 QQ 拉群聊的服务）拉哪些群。
 * 表已经存在就跳过，不会改已有数据。
 *
 * 怎么跑：pnpm migrate:qce-sync-groups
 * 会写数据库（CREATE TABLE）。
 */
import './load-env';
import type { RowDataPacket } from 'mysql2';
import pool from '../app/lib/db';

async function main() {
  const [tables] = await pool.query<RowDataPacket[]>(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'qce_sync_groups'`,
  );
  if (tables.length > 0) {
    console.log('qce_sync_groups 表已存在，跳过');
    return;
  }
  await pool.query(
    `CREATE TABLE qce_sync_groups (
       group_code VARCHAR(32) NOT NULL COMMENT 'QQ 群号',
       group_name VARCHAR(255) NOT NULL DEFAULT '' COMMENT '群名（冗余展示用）',
       create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
       PRIMARY KEY (group_code)
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='QCE 定时同步的群白名单'`,
  );
  console.log('已创建 qce_sync_groups 表');
}

main()
  .catch((e) => {
    console.error('迁移失败：', e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
