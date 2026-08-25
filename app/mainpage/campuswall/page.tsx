import { PlusIcon } from "@heroicons/react/24/outline";
import Search from "@/app/ui/components/search";
import Table from "@/app/ui/campuswall/table"

export default async function CampusWall(
  { searchParams }: {
    searchParams?: Promise<{ query?: string }>;
  }
) {
  const params = await searchParams;
  const query = params?.query || "";

  return (
    <div className="p-4">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* 顶部工具栏 */}
        <div className="flex items-center gap-3">
          {/* 搜索框 */}
          <Search placeholder="搜索帖子内容..." />

          {/* 发帖按钮 */}
          <button className="flex items-center gap-1.5 rounded-xl bg-[#936dff] px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#7c5ce0] hover:shadow-lg hover:shadow-[#936dff]/25 active:scale-[0.98] cursor-pointer">
            <PlusIcon className="h-4 w-4" />
            发帖
          </button>
        </div>

        {/* 帖子列表 */}
        <Table query={query} />
      </div>
    </div>
  );
}