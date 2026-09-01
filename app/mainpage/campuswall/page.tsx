import Table from '@/app/ui/campuswall/table'
import CampusWallToolbar from '@/app/ui/campuswall/campuswall-toolbar'
import { campusWallSearchParamsSchema } from '@/app/lib/validations'

export default async function CampusWall(
  { searchParams }: {
    searchParams?: Promise<{ query?: string; postId?: string }>;
  }
) {
  const params = await searchParams;
  const parsed = campusWallSearchParamsSchema.safeParse(params ?? {});
  const query = parsed.success ? parsed.data.query : '';
  const openPostId = parsed.success ? parsed.data.postId : null;

  return (
    <div>
      <div className="mx-auto max-w-7xl space-y-4">
        <CampusWallToolbar />
        <Table query={query} openPostId={openPostId} />
      </div>
    </div>
  )
}
