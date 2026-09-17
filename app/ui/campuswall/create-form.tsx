'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChatBubbleLeftRightIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/app/ui/button';
import { useState } from 'react';
import { createPost } from '@/app/lib/actions';
import ImagePicker, { useImagePicker } from '@/app/ui/components/image-picker';
import PostCard from '@/app/ui/components/post-card';
import { useAuth } from '@/app/ui/providers/auth-provider';
import { Toggle } from '@/app/ui/settings/settings-panel';

export default function CreateForm() {
  const router = useRouter();
  const { username, nickname, avatar, userQQNumber } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [message, setMessage] = useState('');
  const [isPending, setIsPending] = useState(false);
  const imagePicker = useImagePicker();

  const handleSubmit = async (formData: FormData) => {
    setMessage('');
    setIsPending(true);

    try {
      // 文件以 state 为准重建，保证缩略图移除后不会多传
      formData.delete('images');
      imagePicker.files.forEach((file) => formData.append('images', file));
      const result = await createPost(formData);
      if (result.success) {
        setTitle('');
        setContent('');
        setAnonymous(false);
        imagePicker.clear();
        router.push('/mainpage/campuswall');
        router.refresh();
      } else {
        setMessage(result.message);
      }
    } catch {
      setMessage('提交失败，请重试');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form
      action={handleSubmit}
      className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
    >
      <div className="min-w-0 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[#1F2937]">
            发布新帖
          </h2>
          <p className="text-sm text-[#64748B]">
            分享你的想法，参与校园讨论
          </p>
        </div>

        <div className="space-y-4">
          {/* 标题 */}
          <div>
            <label
              className="mb-2 block text-sm font-medium text-[#374151]"
              htmlFor="title"
            >
              标题
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] py-3 pl-11 text-sm text-[#1F2937] outline-none transition-all placeholder:text-[#9CA3AF] focus:border-[#936dff] focus:bg-white focus:ring-2 focus:ring-[#936dff]/20"
                id="title"
                type="text"
                name="title"
                placeholder="给你的帖子起个标题"
                required
                maxLength={50}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <ChatBubbleLeftRightIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF] transition-colors peer-focus:text-[#936dff]" />
            </div>
          </div>

          {/* 内容 */}
          <div>
            <label
              className="mb-2 block text-sm font-medium text-[#374151]"
              htmlFor="content"
            >
              内容
            </label>
            <textarea
              className="block w-full resize-none rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm text-[#1F2937] outline-none transition-all placeholder:text-[#9CA3AF] focus:border-[#936dff] focus:bg-white focus:ring-2 focus:ring-[#936dff]/20"
              id="content"
              name="content"
              placeholder="说点什么吧..."
              rows={6}
              required
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>
          <ImagePicker picker={imagePicker} />
          <Toggle
            checked={anonymous}
            name="anonymous"
            onChange={(next) => {
              setAnonymous(next);
            }}
            label="匿名发布"
            description="发布帖子时匿名"
          />
          {/* 错误提示 */}
          <div
            className="flex min-h-[20px] items-center gap-1.5"
            aria-live="polite"
            aria-atomic="true"
          >
            {message && (
              <>
                <ExclamationCircleIcon className="h-4 w-4 shrink-0 text-red-500" />
                <p className="text-sm text-red-500">{message}</p>
              </>
            )}
          </div>
        </div>
        <input type="hidden" name="anonymous" value={anonymous ? '1' : '0'} />

        <div className="flex justify-end gap-3 sm:gap-4">
          <Link
            href="/mainpage/campuswall"
            className="flex h-10 flex-1 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] transition-colors hover:bg-gray-50 sm:flex-none"
          >
            取消
          </Link>
          <Button
            aria-disabled={isPending}
            className="flex-1 transition-all hover:shadow-lg hover:shadow-[#936dff]/25 active:scale-[0.98] sm:flex-none"
          >
            {isPending ? '发布中...' : '发布'}
          </Button>
        </div>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-6">
        <p className="mb-2 text-sm font-medium text-[var(--color-muted)]">
          发布后的样子
        </p>
        <div aria-hidden className="pointer-events-none">
          <PostCard
            postId={0}
            title={title.trim() || '标题'}
            authorUsername={username ?? ''}
            authorNickname={nickname || username || '我'}
            authorQQNumber={userQQNumber ?? ''}
            authorAvatar={avatar}
            hasAuthorQQ={Boolean(userQQNumber)}
            content={content}
            postType={null}
            viewCount={0}
            praiseCount={0}
            commentCount={0}
            shareCount={0}
            isPraised={0}
            isFavorited={0}
            isDeleted={0}
            isAnonymous={anonymous ? 1 : 0}
            imgsUrl={JSON.stringify(imagePicker.urls)}
            createTime={new Date()}
            openPostId={null}
            isAdmin={false}
            ownsModal={true}
          />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          {anonymous
            ? '匿名发布后，卡片只显示「匿名用户」，不会带上你的昵称和头像。'
            : '发布后会用你现在的昵称和头像；想改身份，先去「我的」里更新资料。'}
        </p>
      </aside>
    </form>
  );
}
