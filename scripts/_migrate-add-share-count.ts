import './load-env';
import type { RowDataPacket } from 'mysql2';
import pool from '../app/lib/db';

async function main() {
  const [cols] = await pool.query<RowDataPacket[]>(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'second_hand_posts'
       AND COLUMN_NAME = 'share_count'`,
  );
  if (cols.length === 0) {
    await pool.query(
      `ALTER TABLE second_hand_posts
       ADD COLUMN share_count BIGINT NOT NULL DEFAULT 0 COMMENT '分享次数'`,
    );
    console.log('已添加 share_count 列');
  } else {
    console.log('share_count 列已存在，跳过');
  }
}

main()
  .catch((e) => {
    console.error('迁移失败：', e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
