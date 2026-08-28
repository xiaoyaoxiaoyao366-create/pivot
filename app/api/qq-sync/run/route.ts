import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/app/lib/qq-sync/guard';
import { runQqSync } from '@/app/lib/qq-sync/collector';
import { getPendingPosts, getSyncState } from '@/app/lib/qq-sync/storage';
import { isLlmConfigured } from '@/app/lib/qq-sync/llm';

/**
 * QQ 同步任务控制（仅管理员）：
 * GET  查看同步状态（上次运行时间、暂存帖子数、LLM 配置状态）
 * POST 立即触发一次同步
 */
export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }

  const [state, pendingPosts] = await Promise.all([getSyncState(), getPendingPosts()]);
  return NextResponse.json({
    lastRunAt: state.lastRunAt,
    pendingCount: pendingPosts.length,
    llmConfigured: isLlmConfigured(),
  });
}

export async function POST() {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }

  const summary = await runQqSync();
  return NextResponse.json(summary, { status: summary.ok ? 200 : 500 });
}
