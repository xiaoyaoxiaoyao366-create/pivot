'use client';

import { useCallback, useRef, useState, useTransition } from 'react';
import SecondHandCard, { type SecondHandCardProps } from '@/app/ui/components/second-hand-card';
import { fetchMoreSecondHandPosts } from '@/app/lib/actions';
import type { SecondHandListCursor } from '@/app/lib/types';
import { useResourceFilters } from '@/app/ui/resources/resource-filters-context';
import {
  splitIntoColumns,
  useColumnCount,
  useSentinelLoadMore,
} from '@/app/hooks/use-column-feed';

export default function ResourceFeed({
  initialPosts,
  initialCursor,
  openSecondHandPostId,
}: {
  initialPosts: Omit<SecondHandCardProps, 'openSecondHandPostId'>[];
  initialCursor: SecondHandListCursor | null;
  openSecondHandPostId: number | null;
}) {
  const {
    query,
    sellingType,
    postType,
    priceNegotiable,
    minPriceCent,
    maxPriceCent,
  } = useResourceFilters();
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
        const result = await fetchMoreSecondHandPosts(
          currentCursor,
          query,
          sellingType,
          postType,
          priceNegotiable,
          minPriceCent,
          maxPriceCent,
        );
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
  }, [cursor, query, sellingType, postType, priceNegotiable, minPriceCent, maxPriceCent]);

  useSentinelLoadMore(sentinelRef, Boolean(cursor), loadMore);

  if (posts.length === 0) {
    return (
      <p className="py-16 text-center text-sm text-[var(--color-muted)]">
        暂无二手帖子
      </p>
    );
  }

  const columns = splitIntoColumns(posts, columnCount);

  return (
    <div>
      <div className="flex items-start gap-4">
        {columns.map((columnPosts, columnIndex) => (
          <div key={columnIndex} className="flex min-w-0 flex-1 flex-col">
            {columnPosts.map((post) => (
              <div key={post.postId} className="mb-4">
                <SecondHandCard {...post} openSecondHandPostId={openSecondHandPostId} />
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
