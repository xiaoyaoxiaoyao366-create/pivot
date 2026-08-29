import { NextResponse } from 'next/server';
import { importPendingPosts } from '@/app/lib/actions/posts';

/**
 * 把暂存 JSON 中的帖子导入 post_cards 表（仅管理员）。
 * POST /api/qq-sync/import
 */
export async function POST() {
  const result = await importPendingPosts();
  return NextResponse.json(result, { status: result.success ? 200 : 500 });
}
