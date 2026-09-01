'use client';

import { useSearchParams } from 'next/navigation';
import { shareSecondHandPost } from '@/app/lib/actions';
import ShareButton from '@/app/ui/components/share-button';
import SecondHandBody from '@/app/ui/components/second-hand-body';

export interface SecondHandModalProps {
  postId: number;
  postItemName: string;
  priceCent: number | null;
  content: string | null;
  sellingType: string;
  postType: string;
  createTime: Date | string;
  authorNickname: string;
  authorQQNumber: string | number;
  hasAuthorQQ: boolean;
  shareCount: number;
  visible: boolean;
  onClose: () => void;
}

export default function SecondHandModal({
  postId,
  postItemName,
  priceCent,
  content,
  sellingType,
  postType,
  createTime,
  authorNickname,
  authorQQNumber,
  hasAuthorQQ,
  shareCount,
  visible,
  onClose,
}: SecondHandModalProps) {
  const searchParams = useSearchParams();

  const buildShareUrl = (id: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('secondHandPostId', String(id));
    return `${window.location.origin}/mainpage/resources?${params.toString()}`;
  };

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={postItemName}
        className={`relative flex w-full max-w-lg max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl transition-transform duration-300 ${
          visible ? 'scale-100' : 'scale-90'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-slate-400 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-sm transition-colors hover:bg-white hover:text-slate-600 cursor-pointer"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-12 sm:px-5 sm:pb-5">
          <SecondHandBody
            postItemName={postItemName}
            priceCent={priceCent}
            content={content}
            sellingType={sellingType}
            postType={postType}
            createTime={createTime}
            authorNickname={authorNickname}
            authorQQNumber={authorQQNumber}
            hasAuthorQQ={hasAuthorQQ}
            variant="modal"
          />
        </div>

        <footer className="mt-auto flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 px-4 py-3 sm:px-5 text-slate-400">
          <ShareButton
            postId={postId}
            shareCount={shareCount}
            label="分享"
            buildShareUrl={buildShareUrl}
            onShareCounted={shareSecondHandPost}
          />
        </footer>
      </div>
    </div>
  );
}
