'use client';

import { useCallback, useEffect, useState } from 'react';
import { SurfaceCard } from '@/app/ui/components/page-frame';
import type { QqCategory } from '@/app/lib/qq-sync/types';

/**
 * QQ 群聊同步管理面板（仅管理员可见）：
 * - 分类增删（分类决定 LLM 分类的标签和内容最终出现在哪个页面）
 * - 手动触发一次同步、查看暂存帖子数量
 */

const PAGE_OPTIONS: Array<{ value: QqCategory['page']; label: string }> = [
  { value: 'campuswall', label: '校园墙' },
  { value: 'resources', label: '二手资源页' },
  { value: 'activities', label: '活动信息页' },
];

function pageLabel(page: QqCategory['page']): string {
  return PAGE_OPTIONS.find((option) => option.value === page)?.label ?? page;
}

interface SyncStatus {
  lastRunAt: number;
  pendingCount: number;
  llmConfigured: boolean;
}

export default function QqSyncPanel() {
  const [categories, setCategories] = useState<QqCategory[]>([]);
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [newName, setNewName] = useState('');
  const [newPage, setNewPage] = useState<QqCategory['page']>('campuswall');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [categoriesRes, statusRes] = await Promise.all([
        fetch('/api/qq-sync/categories'),
        fetch('/api/qq-sync/run'),
      ]);
      if (!categoriesRes.ok || !statusRes.ok) {
        setMessage('加载失败，请确认已用管理员账号登录');
        return;
      }
      setCategories(((await categoriesRes.json()) as { categories: QqCategory[] }).categories);
      setStatus((await statusRes.json()) as SyncStatus);
    } catch {
      setMessage('加载失败，请检查网络');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const request = async (
    path: string,
    init: RequestInit,
    successMessage: string,
  ) => {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(path, init);
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(body.message || '操作失败');
        return false;
      }
      setMessage(successMessage);
      return true;
    } catch {
      setMessage('操作失败，请检查网络');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleAddCategory = async () => {
    const ok = await request(
      '/api/qq-sync/categories',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), page: newPage }),
      },
      `已添加分类「${newName.trim()}」`,
    );
    if (ok) {
      setNewName('');
      await load();
    }
  };

  const handleRemoveCategory = async (name: string) => {
    const ok = await request(
      '/api/qq-sync/categories',
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      },
      `已删除分类「${name}」`,
    );
    if (ok) await load();
  };

  const handleRunNow = async () => {
    const ok = await request(
      '/api/qq-sync/run',
      { method: 'POST' },
      '同步完成，结果已写入暂存 JSON',
    );
    if (ok) await load();
  };

  return (
    <SurfaceCard hover={false}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">
            QQ 群聊同步
          </h2>
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            定时任务每 30 分钟抓取群聊消息，由大模型分类后暂存为 post_cards 格式 JSON，等待导入数据库。
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleRunNow()}
          className="h-9 shrink-0 cursor-pointer rounded-xl bg-[var(--color-brand-purple)] px-3 text-xs font-medium text-white transition-all hover:bg-[var(--color-brand-deep-purple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? '处理中…' : '立即同步'}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--color-muted)]">
        <span className="rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 text-[var(--color-brand-deep-purple)]">
          暂存帖子：{status?.pendingCount ?? '—'} 条
        </span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5">
          LLM 配置：{status?.llmConfigured ? '已配置' : '未配置 LLM_API_KEY'}
        </span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5">
          上次同步：
          {status?.lastRunAt
            ? new Date(status.lastRunAt).toLocaleString('zh-CN', { hour12: false })
            : '尚未运行'}
        </span>
      </div>

      <div className="mt-4">
        <h3 className="text-xs font-medium text-[var(--color-charcoal)]">分类（增加 / 删除）</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {categories.map((category) => (
            <li key={category.name}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-lavender-light)]/60 py-1 pl-3 pr-1.5 text-xs text-[var(--color-brand-deep-purple)]">
                {category.name}
                <span className="text-[10px] text-[var(--color-muted)]">
                  → {pageLabel(category.page)}
                </span>
                <button
                  type="button"
                  aria-label={`删除分类 ${category.name}`}
                  disabled={busy}
                  onClick={() => void handleRemoveCategory(category.name)}
                  className="cursor-pointer rounded-full px-1.5 text-slate-400 transition-colors hover:bg-white/70 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ×
                </button>
              </span>
            </li>
          ))}
          {categories.length === 0 ? (
            <li className="text-xs text-[var(--color-muted)]">暂无分类，请添加</li>
          ) : null}
        </ul>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="新分类名（2-12 字）"
          maxLength={12}
          className="block w-full rounded-xl border border-slate-200 bg-[#F9FAFB] px-3 py-2 text-sm text-[#1F2937] outline-none transition-all focus:border-[var(--color-brand-purple)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-purple)]/20 sm:max-w-48"
        />
        <select
          value={newPage}
          onChange={(event) => setNewPage(event.target.value as QqCategory['page'])}
          className="block cursor-pointer rounded-xl border border-slate-200 bg-[#F9FAFB] px-3 py-2 text-sm text-[#1F2937] outline-none transition-all focus:border-[var(--color-brand-purple)] focus:bg-white sm:w-36"
        >
          {PAGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy || newName.trim().length < 2}
          onClick={() => void handleAddCategory()}
          className="h-10 shrink-0 cursor-pointer rounded-xl bg-white px-4 text-sm font-medium text-[var(--color-charcoal)] ring-1 ring-slate-200 transition-all hover:ring-[var(--color-brand-purple)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          添加分类
        </button>
      </div>

      {message ? (
        <p
          className="mt-3 rounded-xl bg-[var(--color-lavender-light)] px-3 py-2 text-xs text-[var(--color-brand-deep-purple)]"
          role="status"
        >
          {message}
        </p>
      ) : null}
    </SurfaceCard>
  );
}
