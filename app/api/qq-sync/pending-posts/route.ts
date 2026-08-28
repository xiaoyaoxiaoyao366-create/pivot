import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/app/lib/qq-sync/guard';
import { deletePendingPosts, getPendingPosts } from '@/app/lib/qq-sync/storage';

/**
 * 暂存帖子管理（仅管理员）。数据来自 data/qq-sync/pending-posts.json，
 * 结构符合 post_cards 表，等待导入数据库。
 *
 * GET              列出全部暂存帖子
 * DELETE ?all=1    清空
 * DELETE ?ids=a,b  按暂存条目删除（ids 为逗号分隔的 messageIds 首个 id）
 */
export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }
  return NextResponse.json({ posts: await getPendingPosts() });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }

  const params = new URL(request.url).searchParams;
  const posts = await getPendingPosts();

  if (params.get('all') === '1') {
    await deletePendingPosts([]);
    return NextResponse.json({ removed: posts.length });
  }

  const ids = (params.get('ids') || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  if (ids.length === 0) {
    return NextResponse.json({ message: '缺少 ids 或 all 参数' }, { status: 400 });
  }

  // 用每条暂存帖子的首个 messageId 作为该帖子的标识
  const removed = await deletePendingPosts(ids);
  return NextResponse.json({ removed });
}
