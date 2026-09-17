'use client';

import { useSecondHandModal } from '@/app/hooks/use-second-hand-modal';
import SecondHandModal from '@/app/ui/components/second-hand-modal';
import SecondHandBody from '@/app/ui/components/second-hand-body';

export interface SecondHandCardProps {
  postId: number;
  postItemName: string;
  priceCent: number | null;
  content: string | null;
  sellingType: string;
  postType: string;
  createTime: Date | string;
  authorNickname: string;
  authorQQNumber: string | number;
  authorAvatar: string | null;
  hasAuthorQQ: boolean;
  imgsUrl: string | null;
  shareCount: number;
  openSecondHandPostId?: number | null;
  /** 同页重复帖只让一张卡挂弹窗 */
  ownsModal?: boolean;
}

export default function SecondHandCard({
  postId,
  postItemName,
  priceCent,
  content,
  sellingType,
  postType,
  createTime,
  authorNickname,
  authorQQNumber,
  authorAvatar,
  hasAuthorQQ,
  imgsUrl,
  shareCount = 0,
  openSecondHandPostId = null,
  ownsModal = true,
}: SecondHandCardProps) {
  const modal = useSecondHandModal({ postId, openSecondHandPostId, ownsModal });

  return (
    <>
      <article
        role="button"
        tabIndex={0}
        onClick={() => modal.open()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            modal.open();
          }
        }}
        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 ease-out hover:scale-101 hover:border-[var(--color-brand-purple)]/30 hover:shadow-[0_16px_32px_-16px_rgba(147,109,255,0.45)] sm:p-5"
      >
        <SecondHandBody
          postItemName={postItemName}
          priceCent={priceCent}
          content={content}
          sellingType={sellingType}
          postType={postType}
          createTime={createTime}
          authorNickname={authorNickname}
          authorQQNumber={authorQQNumber}
          authorAvatar={authorAvatar}
          hasAuthorQQ={hasAuthorQQ}
          imgsUrl={imgsUrl}
        />
      </article>

      {ownsModal && modal.mounted ? (
        <SecondHandModal
          postId={postId}
          postItemName={postItemName}
          priceCent={priceCent}
          content={content}
          sellingType={sellingType}
          postType={postType}
          createTime={createTime}
          authorNickname={authorNickname}
          authorQQNumber={authorQQNumber}
          authorAvatar={authorAvatar}
          hasAuthorQQ={hasAuthorQQ}
          imgsUrl={imgsUrl}
          shareCount={shareCount}
          visible={modal.visible}
          onClose={modal.close}
        />
      ) : null}
    </>
  );
}
