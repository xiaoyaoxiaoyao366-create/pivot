import { NextResponse } from 'next/server';
import { firstIssueMessage, qqCategoryNameSchema, qqCategorySchema } from '@/app/lib/validations';
import { requireAdminApi } from '@/app/lib/qq-sync/guard';
import { addCategory, getCategories, removeCategory } from '@/app/lib/qq-sync/storage';

/**
 * QQ 同步分类管理（仅管理员）：
 * GET    列出全部分类（含目标页面）
 * POST   { name, page } 新增分类
 * DELETE { name }      删除分类
 */
export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }
  return NextResponse.json({ categories: await getCategories() });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }

  const parsed = qqCategorySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: firstIssueMessage(parsed.error) }, { status: 400 });
  }

  const categories = await addCategory(parsed.data);
  return NextResponse.json({ categories });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return NextResponse.json({ message: guard.message }, { status: guard.status });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = qqCategoryNameSchema.safeParse(body.name);
  if (!parsed.success) {
    return NextResponse.json({ message: firstIssueMessage(parsed.error) }, { status: 400 });
  }

  const categories = await removeCategory(parsed.data);
  return NextResponse.json({ categories });
}
