'use client';

import { useState } from 'react';
import ImageLightbox from '@/app/ui/components/image-lightbox';

/** 卡片里最多直出的图片数，超出叠 +N 蒙层 */
const CARD_MAX_VISIBLE = 6;

interface PostImagesProps {
  urls: string[];
  /** card：列表截断展示；modal：弹窗全量展示 */
  variant?: 'card' | 'modal';
}

/**
 * 帖子图片九宫格：1 张单图、2/4 张两列、其余三列。
 * 卡片态只展示、点击冒泡给帖子卡；弹窗态点击打开 ImageLightbox。
 */
export default function PostImages({ urls, variant = 'card' }: PostImagesProps) {
  // 放大查看的起始下标；null = 关闭（仅 modal 会写入）
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (urls.length === 0) return null;

  const isModal = variant === 'modal';
  const visibleUrls = isModal ? urls : urls.slice(0, CARD_MAX_VISIBLE);
  const hiddenCount = urls.length - visibleUrls.length;
  const gridCols =
    urls.length === 1
      ? 'grid-cols-1'
      : urls.length === 2 || urls.length === 4
        ? 'grid-cols-2'
        : 'grid-cols-3';
  const cellClass = `relative overflow-hidden rounded-lg bg-slate-100 ${urls.length === 1 ? 'aspect-[4/3] max-h-72' : 'aspect-square'
    }`;

  return (
    <>
      <div className={`grid gap-1.5 ${gridCols}`}>
        {visibleUrls.map((url, i) => {
          const isLastVisible = !isModal && hiddenCount > 0 && i === visibleUrls.length - 1;
          const media = (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`帖子图片 ${i + 1}`}
                loading="lazy"
                className={`h-full w-full object-cover${isModal ? ' transition-transform duration-200 hover:scale-105' : ''}`}
              />
              {isLastVisible ? (
                <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg font-semibold text-white">
                  +{hiddenCount}
                </span>
              ) : null}
            </>
          );

          return isModal ? (
            <button
              key={url}
              type="button"
              onClick={(e) => {
                // 点图不要翻面/关掉帖子面板
                e.stopPropagation();
                setLightboxIndex(i);
              }}
              className={`block w-full cursor-zoom-in ${cellClass} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)]`}
            >
              {media}
            </button>
          ) : (
            <div key={url} className={cellClass}>
              {media}
            </div>
          );
        })}
      </div>

      {isModal && lightboxIndex !== null ? (
        <ImageLightbox
          urls={urls}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      ) : null}
    </>
  );
}
