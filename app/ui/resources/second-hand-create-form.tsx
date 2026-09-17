'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  ExclamationCircleIcon,
  MagnifyingGlassIcon,
  TagIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/app/ui/button';
import FilterChips from '@/app/ui/components/filter-chips';
import ImagePicker, { useImagePicker } from '@/app/ui/components/image-picker';
import SecondHandCard from '@/app/ui/components/second-hand-card';
import { Toggle } from '@/app/ui/settings/settings-panel';
import { createSecondHandPost } from '@/app/lib/actions';
import { useAuth } from '@/app/ui/providers/auth-provider';
import {
  MAX_PRICE_YUAN,
  SECOND_HAND_POST_TYPES,
  SECOND_HAND_SELLING_TYPES,
} from '@/app/lib/validations';

const fieldClass =
  'block w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-[var(--color-charcoal)] outline-none transition-all placeholder:text-slate-400 focus:border-[var(--color-brand-purple)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-purple)]/20';

const labelClass = 'mb-2 block text-sm font-medium text-[var(--color-charcoal)]';

/** 元 → 分（预览用，与服务端 yuanToCent 同规则）；非法输入返回 null */
function yuanInputToCent(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE_YUAN) return null;
  return Math.round(n * 100);
}

export default function SecondHandCreateForm() {
  const router = useRouter();
  const { username, nickname, avatar, userQQNumber } = useAuth();
  // 默认为出售类型
  const [sellingType, setSellingType] = useState<string>(SECOND_HAND_SELLING_TYPES[0]);
  // 默认为学习资料类型
  const [postType, setPostType] = useState<string>(SECOND_HAND_POST_TYPES[0]);
  // 物品名称
  const [itemName, setItemName] = useState('');
  // 价格
  const [priceYuan, setPriceYuan] = useState('');
  // 面议
  const [negotiable, setNegotiable] = useState(false);
  // 正文内容
  const [content, setContent] = useState('');
  // 错误提示
  const [message, setMessage] = useState('');
  // 是否正在提交
  const [isPending, setIsPending] = useState(false);
  const imagePicker = useImagePicker();

  const handleSubmit = async (formData: FormData) => {
    // 清空消息，设置正在加载
    setMessage('');
    setIsPending(true);

    try {
      // 文件以 state 为准重建，保证缩略图移除后不会多传
      formData.delete('images');
      imagePicker.files.forEach((file) => formData.append('images', file));
      // 提交表单
      const result = await createSecondHandPost(formData);
      // 提交成功，直接返回二手资源页
      if (result.success) {
        router.push('/mainpage/resources');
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
      {/* 状态驱动的值走隐藏输入进 FormData（对齐校园墙 create-form 的 anonymous 做法） */}
      <input type="hidden" name="sellingType" value={sellingType} />
      <input type="hidden" name="postType" value={postType} />
      <input type="hidden" name="priceNegotiable" value={negotiable ? '1' : '0'} />

      {/* 左栏：表单工作台 */}
      <div className="min-w-0 space-y-6">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[var(--color-navy-deep)]">
            发布二手帖
          </h2>
          <p className="text-sm text-[var(--color-muted)]">
            出售闲置，或写下你在找的东西
          </p>
        </div>

        {/* 出售 / 求购：分段开关 */}
        <div>
          <span id="selling-type-label" className={labelClass}>
            出售还是求购
          </span>
          <div
            role="radiogroup"
            aria-labelledby="selling-type-label"
            className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5"
          >
            {SECOND_HAND_SELLING_TYPES.map((type) => {
              const active = type === sellingType;
              const Icon = type === '出售' ? TagIcon : MagnifyingGlassIcon;
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSellingType(type)}
                  className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)] active:scale-[0.98] ${active
                    ? 'bg-white text-[var(--color-brand-deep-purple)] shadow-[0_2px_8px_-2px_rgba(15,23,42,0.15)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-charcoal)]'
                    }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {type === '出售' ? '我要出售' : '我要求购'}
                </button>
              );
            })}
          </div>
        </div>

        {/* 物品名称 */}
        <div>
          <div className="flex items-baseline justify-between">
            <label className={labelClass} htmlFor="postItemName">
              物品名称
            </label>
            <span className="text-xs tabular-nums text-slate-400">
              {itemName.length}/30
            </span>
          </div>
          <input
            className={fieldClass}
            id="postItemName"
            type="text"
            name="postItemName"
            placeholder="例如：九成新高等数学教材"
            required
            minLength={2}
            maxLength={30}
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
          />
        </div>

        {/* 物品类型 */}
        <div>
          <span id="post-type-label" className={labelClass}>
            物品类型
          </span>
          <div aria-labelledby="post-type-label">
            <FilterChips
              options={SECOND_HAND_POST_TYPES}
              value={postType}
              onChange={setPostType}
            />
          </div>
        </div>

        {/* 价格 + 面议 */}
        <div>
          <div className="flex items-baseline justify-between">
            <label className={labelClass} htmlFor="priceYuan">
              价格
            </label>
            <span className="text-xs text-slate-400">单位：元</span>
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">
              ¥
            </span>
            <input
              className={`${fieldClass} pl-8 tabular-nums disabled:cursor-not-allowed disabled:opacity-40`}
              id="priceYuan"
              type="number"
              inputMode="decimal"
              name="priceYuan"
              placeholder={negotiable ? '已选择面议' : '0.00'}
              min={0}
              max={MAX_PRICE_YUAN}
              step="0.01"
              disabled={negotiable}
              value={negotiable ? '' : priceYuan}
              onChange={(e) => setPriceYuan(e.target.value)}
            />
          </div>
          <div className="-mx-1 px-1">
            <Toggle
              checked={negotiable}
              name="priceNegotiable"
              onChange={setNegotiable}
              label="价格面议"
              description="不在帖子里标明具体价格，私聊再谈"
            />
          </div>
        </div>

        {/* 描述 */}
        <div>
          <div className="flex items-baseline justify-between">
            <label className={labelClass} htmlFor="content">
              描述
            </label>
            <span className="text-xs tabular-nums text-slate-400">
              {content.length}/2000
            </span>
          </div>
          <textarea
            className={`${fieldClass} resize-none`}
            id="content"
            name="content"
            placeholder="成色、入手渠道、交易地点、什么时候方便面交..."
            rows={6}
            required
            minLength={5}
            maxLength={2000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>

        {/* 图片 */}
        <ImagePicker picker={imagePicker} />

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

        <div className="flex justify-end gap-3 sm:gap-4">
          <Link
            href="/mainpage/resources"
            className="flex h-10 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-[var(--color-charcoal)] transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)] sm:flex-none"
          >
            取消
          </Link>
          <Button
            aria-disabled={isPending}
            className="flex-1 transition-all hover:shadow-lg hover:shadow-[var(--color-brand-purple)]/25 active:scale-[0.98] sm:flex-none"
          >
            {isPending ? '发布中...' : '发布'}
          </Button>
        </div>
      </div>

      {/* 右栏：实时预览（所见即所得，复用列表卡片的正文组件） */}
      <aside className="min-w-0 lg:sticky lg:top-6">
        <p className="mb-2 text-sm font-medium text-[var(--color-muted)]">
          发布后的样子
        </p>
        <div aria-hidden className="pointer-events-none">
          <SecondHandCard
            postId={0}
            postItemName={itemName.trim() || '物品名称'}
            priceCent={negotiable ? null : yuanInputToCent(priceYuan)}
            content={content}
            sellingType={sellingType}
            postType={postType}
            createTime={new Date()}
            authorNickname={nickname || username || '我'}
            authorQQNumber={userQQNumber ?? ''}
            authorAvatar={avatar}
            hasAuthorQQ={Boolean(userQQNumber)}
            imgsUrl={JSON.stringify(imagePicker.urls)}
            shareCount={0}
            openSecondHandPostId={null}
            ownsModal={false}
          />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          发布后会用你现在的昵称、头像和 QQ；想改身份或联系方式，先去「我的」里更新资料。
        </p>
      </aside>
    </form>
  );
}
