'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react';
import PostCard, { type PostCardProps } from '@/app/ui/components/post-card';
import { fetchMorePosts } from '@/app/lib/actions';
import type { PostListCursor } from '@/app/lib/types';

type FeedPost = Omit<PostCardProps, 'openPostId' | 'isAdmin'>;

/** 与 Tailwind 断点对齐：xl=3 列，sm=2 列，其余 1 列 */
function getColumnCount() {
  if (window.matchMedia('(min-width: 1280px)').matches) return 3;
  if (window.matchMedia('(min-width: 640px)').matches) return 2;
  return 1;
}

function subscribeColumnCount(callback: () => void) {
  const queries = ['(min-width: 1280px)', '(min-width: 640px)'].map((q) =>
    window.matchMedia(q),
  );
  queries.forEach((mq) => mq.addEventListener('change', callback));
  return () => queries.forEach((mq) => mq.removeEventListener('change', callback));
}

function getScrollParent(el: HTMLElement | null): Element | null {
  let node = el?.parentElement ?? null;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
    node = node.parentElement;
  }
  return null;
}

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
  // 服务端与首次水合都按 1 列渲染，避免列数不同导致 HTML 对不上
  const [columnCount, setColumnCount] = useState(1);

  useLayoutEffect(() => {
    const update = () => setColumnCount(getColumnCount());
    update();
    return subscribeColumnCount(update);
  }, []);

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

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !cursor) return;

    const scrollRoot = getScrollParent(sentinel);
    // 相对滚动容器底部提前约 1.5 屏触发，网络延迟时底部仍能接上新帖
    const prefetchPx = Math.round((scrollRoot?.clientHeight ?? window.innerHeight) * 1.5);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      {
        root: scrollRoot,
        rootMargin: `0px 0px ${prefetchPx}px 0px`,
      },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [cursor, loadMore]);

  if (posts.length === 0) {
    return (
      <p className="py-16 text-center text-sm text-[var(--color-muted)]">
        暂无帖子
      </p>
    );
  }

  // 手动分列：帖子按序号取模固定到某一列，追加新页时旧帖位置不变
  const columns: FeedPost[][] = Array.from({ length: columnCount }, () => []);
  posts.forEach((post, index) => {
    columns[index % columnCount].push(post);
  });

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
