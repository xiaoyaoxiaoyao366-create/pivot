/**
 * 按文件名顺序执行 migrations/*.sql 里尚未记录的版本。
 * 用法：pnpm migrate
 */
import './load-env';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';

const FILE_RE = /^(\d{3}_.+)\.sql$/;

function statements(sql: string): string[] {
  return sql
    .split(';')
    .map((chunk) => chunk.trim())
    .filter((chunk) => {
      if (!chunk) return false;
      return chunk
        .split(/\r?\n/)
        .some((line) => {
          const t = line.trim();
          return t.length > 0 && !t.startsWith('--');
        });
    });
}

async function main() {
  const host = process.env.DB_HOST;
  const user = process.env.DB_USER;
  const database = process.env.DB_NAME;
  const port = Number(process.env.DB_PORT || 3306);
  if (!host || !user || !database) {
    throw new Error('缺少 DB_HOST / DB_USER / DB_NAME（检查 .env.local）');
  }

  const conn = await mysql.createConnection({
    host,
    user,
    password: process.env.DB_PASSWORD,
    port,
    multipleStatements: false,
  });

  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await conn.changeUser({ database });
  await conn.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id VARCHAR(255) NOT NULL,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const dir = resolve(process.cwd(), 'migrations');
  const files = (await readdir(dir))
    .filter((name) => FILE_RE.test(name))
    .sort();

  const [appliedRows] = await conn.query('SELECT id FROM schema_migrations');
  const applied = new Set(
    (appliedRows as Array<{ id: string }>).map((row) => row.id),
  );

  let ran = 0;
  for (const name of files) {
    const id = name.replace(/\.sql$/, '');
    if (applied.has(id)) {
      console.log(`skip  ${name}`);
      continue;
    }
    const sql = await readFile(resolve(dir, name), 'utf8');
    for (const stmt of statements(sql)) {
      await conn.query(stmt);
    }
    await conn.query('INSERT INTO schema_migrations (id) VALUES (?)', [id]);
    console.log(`apply ${name}`);
    ran += 1;
  }

  await conn.end();
  console.log(ran === 0 ? '已是最新，无需迁移' : `完成 ${ran} 个迁移`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
