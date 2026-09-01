'use client';

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

/** 与 Tailwind 断点对齐：xl=3 列，sm=2 列，其余 1 列 */
export function getColumnCount() {
  if (window.matchMedia('(min-width: 1280px)').matches) return 3;
  if (window.matchMedia('(min-width: 640px)').matches) return 2;
  return 1;
}

export function subscribeColumnCount(callback: () => void) {
  const queries = ['(min-width: 1280px)', '(min-width: 640px)'].map((q) =>
    window.matchMedia(q),
  );
  queries.forEach((mq) => mq.addEventListener('change', callback));
  return () => queries.forEach((mq) => mq.removeEventListener('change', callback));
}

export function getScrollParent(el: HTMLElement | null): Element | null {
  let node = el?.parentElement ?? null;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
    node = node.parentElement;
  }
  return null;
}

export function splitIntoColumns<T>(items: T[], columnCount: number): T[][] {
  const columns: T[][] = Array.from({ length: columnCount }, () => []);
  items.forEach((item, index) => {
    columns[index % columnCount].push(item);
  });
  return columns;
}

/** 服务端与首次水合都按 1 列渲染，避免列数不同导致 HTML 对不上 */
export function useColumnCount() {
  const [columnCount, setColumnCount] = useState(1);

  useLayoutEffect(() => {
    const update = () => setColumnCount(getColumnCount());
    update();
    return subscribeColumnCount(update);
  }, []);

  return columnCount;
}

/** 相对滚动容器底部提前约 1.5 屏触发，网络延迟时底部仍能接上新帖 */
export function useSentinelLoadMore(
  sentinelRef: RefObject<HTMLElement | null>,
  hasMore: boolean,
  loadMore: () => void,
) {
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;

    const scrollRoot = getScrollParent(sentinel);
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
  }, [sentinelRef, hasMore, loadMore]);
}
