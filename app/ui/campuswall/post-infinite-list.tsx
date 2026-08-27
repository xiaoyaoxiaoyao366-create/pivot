'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import PostCard, { type PostCardProps } from '@/app/ui/components/post-card';
import { loadMorePosts } from '@/app/lib/actions/posts';

export default function PostInfiniteList({
  initialPosts,
  query,
  openPostId,
  pageSize,
}: {
  initialPosts: PostCardProps[];
  query: string;
  openPostId: number | null;
  pageSize: number;
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [offset, setOffset] = useState(initialPosts.length);
  const [hasMore, setHasMore] = useState(initialPosts.length >= pageSize);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(hasMore);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    setPosts(initialPosts);
    setOffset(initialPosts.length);
    setHasMore(initialPosts.length >= pageSize);
  }, [initialPosts, pageSize, query]);

  const fetchNextPage = useCallback(async () => {
    if (loadingRef.current || !hasMoreRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    try {
      const result = await loadMorePosts(query, offset);
      setPosts((prev) => [...prev, ...result.posts]);
      setOffset((prev) => prev + result.posts.length);
      setHasMore(result.hasMore);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [offset, query]);

  useEffect(() => {
    if (!hasMore || loading) return;

    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const scrollRoot = document.querySelector('main');

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchNextPage();
        }
      },
      {
        root: scrollRoot,
        rootMargin: '240px',
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage, hasMore, loading]);

  if (posts.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-[var(--color-muted)]">
        {query ? '没有符合条件的帖子' : '还没有帖子，来发第一条吧'}
      </p>
    );
  }

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 xl:columns-3">
        {posts.map((postCard) => (
          <div key={postCard.postId} className="mb-4 break-inside-avoid">
            <PostCard {...postCard} openPostId={openPostId} />
          </div>
        ))}
      </div>

      <div ref={sentinelRef} className="flex justify-center py-6" aria-hidden={!hasMore && !loading}>
        {loading ? (
          <p className="text-sm text-[var(--color-muted)]">加载中…</p>
        ) : hasMore ? (
          <p className="text-sm text-[var(--color-muted)]">继续下滑加载更多</p>
        ) : posts.length > pageSize ? (
          <p className="text-sm text-[var(--color-muted)]">已加载全部帖子</p>
        ) : null}
      </div>
    </>
  );
}
