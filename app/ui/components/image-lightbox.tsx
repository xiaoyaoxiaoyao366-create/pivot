'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
// 和postmodal使用同一套弹窗逻辑
import {
  useLockScrollOnEscape,
  useModalPresence,
} from '@/app/hooks/use-modal-presence';

const navBtnClass =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-slate-900 shadow-[0_4px_16px_rgba(0,0,0,0.45)] ring-1 ring-black/10 transition-colors hover:bg-slate-100 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white';

/** 1 = 默认适配舞台（contain 铺满）；只放大、不把图缩到比适配更小 */
const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
const ZOOM_STEP = 1.25;

// 用来计算图片的显示大小，使图片适应舞台，不会变形
function containSize(
  naturalW: number,
  naturalH: number,
  boxW: number,
  boxH: number,
): { w: number; h: number } {
  if (naturalW <= 0 || naturalH <= 0 || boxW <= 0 || boxH <= 0) return { w: 0, h: 0 };
  const scale = Math.min(boxW / naturalW, boxH / naturalH);
  // 把图片原文件大小乘以缩放比例，得到图片的显示大小
  return { w: naturalW * scale, h: naturalH * scale };
}

interface ImageLightboxProps {
  urls: string[];
  /** 首次打开时展示第几张 */
  initialIndex: number;
  onClose: () => void;
}

/**
 * 图片放大查看：动画节奏与帖子弹窗一致（useModalPresence 双 rAF 进场、
 * 300ms 淡出卸载；遮罩 opacity + 内容 scale-90→100），ESC/遮罩/按钮关闭，多图可左右切换。
 * Portal 到 body，避免被 PostModal 的 3D transform 困在面板 stacking context 里。
 * 图片按舞台 contain，不铺满命中层；顶栏/切图按钮 z-20，避免被图挡住。
 */
export default function ImageLightbox({ urls, initialIndex, onClose }: ImageLightboxProps) {
  const { mounted, visible, show, hide } = useModalPresence();
  const [index, setIndex] = useState(initialIndex);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const observerRef = useRef<ResizeObserver | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const total = urls.length;
  // 旋转角度是180的倍数时， swapped为false
  const swapped = rotation % 180 !== 0;
  const canZoomOut = zoom > ZOOM_MIN + 0.001;
  const canZoomIn = zoom < ZOOM_MAX - 0.001;

  // 缩回适配大小或切图时清零滚动偏移，否则 overflow:auto 残留的 scroll 位置会把图顶出舞台

  useEffect(() => {
    if (zoom > 1) return;
    const el = stageElRef.current;
    if (el) {
      el.scrollLeft = 0;
      el.scrollTop = 0;
    }
  }, [zoom, index]);

  // 将舞台的尺寸存放在stage中
  const setStageNode = useCallback((el: HTMLDivElement | null) => {
    // 将舞台的元素存放在stageElRef中
    stageElRef.current = el;
    // 断开监听器
    observerRef.current?.disconnect();
    // 将监听器设置为null
    observerRef.current = null;
    // 元素卸载了，就置为空，直接退出函数
    if (!el) return;
    // 将舞台大小设置为元素大小
    const update = () => setStage({ w: el.clientWidth, h: el.clientHeight });
    update();
    // 添加监听器，当舞台大小发生变化时，调用update函数
    const ro = new ResizeObserver(update);
    ro.observe(el);
    observerRef.current = ro;
  }, []);

  // 将图片的原始尺寸存放在natural中
  const syncNatural = useCallback((img: HTMLImageElement | null) => {
    if (!img) return;
    if (img.naturalWidth > 0) {
      setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    }
  }, []);
  // 当弹窗显示时，调用show函数
  useEffect(() => {
    show();
  }, [show]);

  // 上一张
  const prev = useCallback(() => {
    // 设置索引
    setIndex((i) => (i - 1 + total) % total);
    // 设置旋转
    setRotation(0);
    // 设置缩放
    setZoom(1);
  }, [total]);
  const next = useCallback(() => {
    setIndex((i) => (i + 1) % total);
    setRotation(0);
    setZoom(1);
  }, [total]);
  // 函数式更新：react将当前的rotation值作为参数传递进来，然后加90
  const rotateCw = useCallback(() => {
    setRotation((deg) => (deg + 90));
  }, []);
  // 放大，最大放大3倍
  const zoomIn = useCallback(() => {
    setZoom((z) => Math.min(ZOOM_MAX, z * ZOOM_STEP));
  }, []);
  // 缩小，最小缩小到1倍
  const zoomOut = useCallback(() => {
    setZoom((z) => Math.max(ZOOM_MIN, z / ZOOM_STEP));
  }, []);
  // 锁定滚动，当mounted为true时，调用hide函数
  useLockScrollOnEscape(mounted, hide, { capture: true });
  // 添加键盘监听：按下左右按键的时候切换图片，按下+/-按键的时候放大缩小
  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => {
      if (total > 1) {
        if (e.key === 'ArrowLeft') prev();
        if (e.key === 'ArrowRight') next();
      }
      if (e.key === '+' || e.key === '=' || e.key === 'Add') {
        // 屏蔽默认行为
        e.preventDefault();
        zoomIn();
      }
      if (e.key === '-' || e.key === 'Subtract') {
        e.preventDefault();
        zoomOut();
      }
    };
    // 挂载监听器
    document.addEventListener('keydown', onKey);
    // 卸载组件时，卸载监听器
    return () => document.removeEventListener('keydown', onKey);
  }, [mounted, total, prev, next, zoomIn, zoomOut]);

  const wasMounted = useRef(false);
  useEffect(() => {
    if (mounted) {
      wasMounted.current = true;
    } else if (wasMounted.current) {
      // 在关灯箱动画结束的时候,通知父组件卸载当前灯箱
      onClose();
    }
  }, [mounted, onClose]);

  if (!mounted) return null;

  // 旋转 90/270 时：把未旋转的图 contain 进「对调后的舞台」，旋转后刚好铺满真实舞台
  // 图片横过来的时候，将box的宽度设置为舞台高度，高度设置为舞台宽度
  const boxW = swapped ? stage.h : stage.w;
  const boxH = swapped ? stage.w : stage.h;
  // 如果舞台和图片的宽度都大于0，则有fit
  const hasFit = stage.w > 0 && stage.h > 0 && natural.w > 0 && natural.h > 0;
  const fitted = containSize(natural.w, natural.h, boxW, boxH);
  const displayW = fitted.w * zoom;
  const displayH = fitted.h * zoom;
  // 旋转后的可视包围盒，用于放大时的滚动容器尺寸
  const visualW = swapped ? displayH : displayW;
  const visualH = swapped ? displayW : displayH;

  return createPortal(
    // 用来装载弹窗所有内容的div
    <div
      className={`fixed inset-0 z-[70] flex flex-col p-4 sm:p-5 transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'
        }`}
    >
      {/* 用来装载遮罩的div */}
      <div className="absolute inset-0 bg-black/80" onClick={hide} aria-hidden />

      {/* 用来装载放大、缩小、旋转、关闭的div */}
      <div
        role="toolbar"
        aria-label="图片操作"
        className="relative z-20 flex shrink-0 items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2">
          <button type="button" onClick={rotateCw} aria-label="顺时针旋转" className={navBtnClass}>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 12a9 9 0 11-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={zoomOut}
            aria-label="缩小"
            aria-disabled={!canZoomOut}
            disabled={!canZoomOut}
            className={navBtnClass}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
          </button>
          <button
            type="button"
            onClick={zoomIn}
            aria-label="放大"
            aria-disabled={!canZoomIn}
            disabled={!canZoomIn}
            className={navBtnClass}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
        {total > 1 ? (
          <span className="rounded-full bg-black/70 px-3 py-1 text-sm tabular-nums text-white ring-1 ring-white/25">
            {index + 1} / {total}
          </span>
        ) : (
          <span />
        )}
        <button type="button" onClick={hide} aria-label="关闭" className={navBtnClass}>
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* items-stretch：舞台高度由视口分配，不能 items-center（否则舞台跟着大图长高，测量值溢出） */}
      {/* 用来装载上一张、图片、下一张的div */}
      <div className="relative mt-3 flex min-h-0 min-w-0 flex-1 items-stretch gap-2 sm:gap-4">
        {total > 1 ? (
          <button
            type="button"
            onClick={prev}
            aria-label="上一张"
            className={`${navBtnClass} relative z-20 self-center`}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        ) : null}

        {/* 用来装载图片的div */}
        <div
          ref={setStageNode}
          role="dialog"
          aria-modal="true"
          aria-label={`查看图片 ${index + 1} / ${total}`}
          className={`relative z-0 h-full flex-1 ${zoom > 1 ? 'overflow-auto' : 'overflow-hidden'
            }`}
        >
          <div
            className={`flex items-center justify-center transition-transform duration-300 ${visible ? 'scale-100' : 'scale-90'
              } ${hasFit ? '' : 'h-full w-full'}`}
            style={
              hasFit
                ? { width: visualW, height: visualH, margin: 'auto' }
                : undefined
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={urls[index]}
              alt={`帖子图片 ${index + 1}`}
              className="rounded-lg object-contain shadow-2xl"
              ref={syncNatural}
              onLoad={(e) => syncNatural(e.currentTarget)}
              style={{
                width: hasFit ? displayW : 'auto',
                height: hasFit ? displayH : 'auto',
                maxWidth: hasFit ? undefined : '100%',
                maxHeight: hasFit ? undefined : '100%',
                transform: `rotate(${rotation}deg)`,
                transformOrigin: 'center center',
                transition: 'all 0.3s ease-in-out',
              }}
            />
          </div>
        </div>

        {total > 1 ? (
          <button
            type="button"
            onClick={next}
            aria-label="下一张"
            className={`${navBtnClass} relative z-20 self-center`}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
