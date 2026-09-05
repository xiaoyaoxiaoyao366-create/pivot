import Search from '@/app/ui/components/search';
import Table from '@/app/ui/management/table';
import { fetchUsers } from '@/app/lib/dal/users';
import { managementSearchParamsSchema } from '@/app/lib/validations';

export default async function ManagementPage(
  { searchParams }: {
    searchParams?: Promise<{ query?: string }>;
  }
) {
  const params = await searchParams;
  const parsed = managementSearchParamsSchema.safeParse(params ?? {});
  const query = parsed.success ? parsed.data.query : '';

  const users = await fetchUsers(query);
  return (
    <div>
      <Search placeholder="输入用户名或源枢号来搜索用户" />
      {!query ? (
        <p className="mt-4 px-3 py-10 text-center text-sm text-[var(--color-muted)]">请输入信息来搜索用户</p>
      ) : (
        <Table users={users} />
      )}
    </div>
  )
}