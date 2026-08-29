import { NextResponse } from 'next/server';
import { z } from 'zod';
import { firstIssueMessage } from '@/app/lib/validations';
import { requireAdminApi } from '@/app/lib/qq-sync/guard';
import { fetchAllGroups } from '@/app/lib/qq-sync/qce-client';
import { getSyncGroups, setSyncGroups } from '@/app/lib/qq-sync/storage';

/**
 * 同步群白名单管理（仅管理员）：
 * GET   列出 QQ 全部群聊 + 是否在白名单中
 * POST  { groupCode, include } 勾选 / 取消勾选某个群
 */
export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }

  let groups;
  try {
    groups = await fetchAllGroups();
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'QCE 群列表获取失败' },
      { status: 502 },
    );
  }

  const allowed = new Set(await getSyncGroups());
  return NextResponse.json({
    groups: groups.map((group) => ({
      groupCode: group.groupCode,
      groupName: group.groupName,
      memberCount: group.memberCount ?? null,
      included: allowed.has(group.groupCode),
    })),
  });
}

const toggleSchema = z.object({
  groupCode: z.string().regex(/^\d{5,12}$/, '群号不合法'),
  include: z.boolean({ error: 'include 需要为布尔值' }),
});

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }

  const parsed = toggleSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: firstIssueMessage(parsed.error) }, { status: 400 });
  }

  const { groupCode, include } = parsed.data;
  const allowed = await getSyncGroups();
  const next = include
    ? [...allowed, groupCode]
    : allowed.filter((code) => code !== groupCode);
  const saved = await setSyncGroups(next);
  return NextResponse.json({ groupCodes: saved });
}
