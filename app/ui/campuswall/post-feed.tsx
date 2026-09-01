'use client';

import { useCallback, useRef, useState, useTransition } from 'react';
import PostCard, { type PostCardProps } from '@/app/ui/components/post-card';
import { fetchMorePosts } from '@/app/lib/actions';
import type { PostListCursor } from '@/app/lib/types';
import {
  splitIntoColumns,
  useColumnCount,
  useSentinelLoadMore,
} from '@/app/hooks/use-column-feed';

type FeedPost = Omit<PostCardProps, 'openPostId' | 'isAdmin'>;

export default function PostFeed({
  initialPosts,
  initialCursor,
  query,
  openPostId,
  isAdmin,
}: {
  initialPosts: FeedPost[];
  initialCursor: PostListCursor | null;
  query: string;
  openPostId: number | null;
  isAdmin: boolean;
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [isPending, startTransition] = useTransition();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const columnCount = useColumnCount();

  const loadMore = useCallback(() => {
    if (!cursor || loadingRef.current) return;
    loadingRef.current = true;
    const currentCursor = cursor;
    startTransition(async () => {
      try {
        const result = await fetchMorePosts(currentCursor, query);
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p.postId));
          const appended = result.posts.filter((p) => !seen.has(p.postId));
          return [...prev, ...appended];
        });
        setCursor(result.nextCursor);
      } finally {
        loadingRef.current = false;
      }
    });
  }, [cursor, query]);

  useSentinelLoadMore(sentinelRef, Boolean(cursor), loadMore);

  if (posts.length === 0) {
    return (
      <p className="py-16 text-center text-sm text-[var(--color-muted)]">
        暂无帖子
      </p>
    );
  }

  // 手动分列：帖子按序号取模固定到某一列，追加新页时旧帖位置不变
  const columns = splitIntoColumns(posts, columnCount);

  return (
    <div>
      <div className="flex items-start gap-4">
        {columns.map((columnPosts, columnIndex) => (
          <div key={columnIndex} className="flex min-w-0 flex-1 flex-col">
            {columnPosts.map((postCard) => (
              <div key={postCard.postId} className="mb-4">
                <PostCard {...postCard} openPostId={openPostId} isAdmin={isAdmin} />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div ref={sentinelRef} className="flex justify-center py-6" aria-hidden={!cursor}>
        {cursor ? (
          <p className="text-sm text-[var(--color-muted)]">
            {isPending ? '加载中…' : '向下滚动加载更多'}
          </p>
        ) : (
          <p className="text-sm text-[var(--color-muted)]/70">没有更多了</p>
        )}
      </div>
    </div>
  );
}
