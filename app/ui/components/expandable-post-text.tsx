'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const MOBILE_QUERY = '(max-width: 767px)';

interface ExpandablePostTextProps {
  text: string;
  onExpand: () => void;
}

// 瀑布流卡片正文：移动端 CSS 截断 6 行，溢出时才出现「查看全文」
export default function ExpandablePostText({ text, onExpand }: ExpandablePostTextProps) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [overflows, setOverflows] = useState(false);

  const measure = useCallback(() => {
    const el = textRef.current;
    if (!el) return;
    if (!window.matchMedia(MOBILE_QUERY).matches) {
      setOverflows(false);
      return;
    }
    setOverflows(el.scrollHeight - el.clientHeight > 1);
  }, []);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;

    measure();

    const media = window.matchMedia(MOBILE_QUERY);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    media.addEventListener('change', measure);
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);

    return () => {
      observer.disconnect();
      media.removeEventListener('change', measure);
      window.removeEventListener('resize', measure);
    };
  }, [measure, text]);

  return (
    <>
      <p
        ref={textRef}
        className="line-clamp-6 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600 md:line-clamp-none"
      >
        {text}
      </p>
      {overflows ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onExpand();
          }}
          className="mt-1.5 inline-flex items-center text-xs font-medium text-[var(--color-brand-blue)] transition-colors hover:text-[var(--color-brand-deep-purple)] md:hidden cursor-pointer"
        >
          查看全文
        </button>
      ) : null}
    </>
  );
}
