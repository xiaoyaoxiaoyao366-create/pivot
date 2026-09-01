'use client';

import { useEffect, useMemo, useState } from 'react';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { SurfaceCard } from '@/app/ui/components/page-frame';
import { fetchQceLastSync, saveQceSyncGroups, triggerQceSyncNow } from '@/app/lib/actions';
import type { QceLastSync } from '@/app/lib/actions';
import type { QceGroup } from '@/app/lib/qce-client';
import type { QceSyncGroup } from '@/app/lib/dal';
import { formatPostTime } from '@/app/lib/utils';

interface QceGroupsPanelProps {
  loadSuccess: boolean;
  loadMessage: string;
  groups: QceGroup[];
  selected: QceSyncGroup[] | null;
  initialRunning: boolean;
  initialLast: QceLastSync | null;
}

export default function QceGroupsPanel({
  loadSuccess,
  loadMessage,
  groups,
  selected,
  initialRunning,
  initialLast,
}: QceGroupsPanelProps) {
  // 白名单表还不存在（selected 为 null）时，页面勾成全选，和「没配就拉全部群」一致。
  const [checked, setChecked] = useState<Set<string>>(
    () =>
      new Set(
        selected === null
          ? groups.map((g) => String(g.groupCode))
          : selected.map((g) => g.groupCode),
      ),
  );
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [running, setRunning] = useState(initialRunning);
  const [last, setLast] = useState<QceLastSync | null>(initialLast);

  useEffect(() => {
    const tick = async () => {
      const status = await fetchQceLastSync();
      setRunning(status.running);
      setLast(status.last);
    };
    const id = setInterval(tick, 3000);
    return () => clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => {
      const code = String(g.groupCode);
      const name = (g.groupName ?? '').toLowerCase();
      return code.includes(q) || name.includes(q);
    });
  }, [groups, query]);

  const toggle = (code: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
    setResult(null);
  };

  const allChecked = groups.length > 0 && checked.size === groups.length;

  const toggleAll = () => {
    const visible = filtered.map((g) => String(g.groupCode));
    const visibleAllChecked = visible.length > 0 && visible.every((c) => checked.has(c));
    // 全选/全不选只动当前搜索结果里的勾；被关键字筛掉的群保持原状，避免误清。
    setChecked((prev) => {
      const next = new Set(prev);
      if (visibleAllChecked) visible.forEach((c) => next.delete(c));
      else visible.forEach((c) => next.add(c));
      return next;
    });
    setResult(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setResult(null);
    // 勾了全部群就存空数组：定时同步看到空表会当成「不限制」，去拉全部群。
    // 只勾一部分才把这些群号写入白名单表。
    const toSave: QceSyncGroup[] = allChecked
      ? []
      : groups
          .filter((g) => checked.has(String(g.groupCode)))
          .map((g) => ({ groupCode: String(g.groupCode), groupName: g.groupName ?? '' }));
    const res = await saveQceSyncGroups(toSave);
    setResult(res);
    setSaving(false);
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setRunning(true);
    setResult(null);
    // 「立即拉取」读的是数据库里已经保存的白名单，页面上刚勾、还没点保存的不生效。
    const res = await triggerQceSyncNow();
    setResult(res);
    const status = await fetchQceLastSync();
    setRunning(status.running);
    setLast(status.last);
    setSyncing(false);
  };

  if (!loadSuccess) {
    return (
      <div className="space-y-4">
        <LastSyncCard running={running} last={last} />
        <SurfaceCard hover={false} className="mx-auto max-w-md text-center">
          <p className="text-base font-medium text-[var(--color-charcoal)]">
            无法加载群列表
          </p>
          <p className="mt-2 text-sm text-[var(--color-muted)]">{loadMessage}</p>
          <p className="mt-2 text-xs text-[var(--color-muted)]/70">
            请确认 QCE 容器在运行且 .env.local 中的 QCE_BASE_URL / QCE_ACCESS_TOKEN 正确。
          </p>
        </SurfaceCard>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <LastSyncCard running={running} last={last} />
      <SurfaceCard hover={false}>
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[var(--color-muted)]">
          共 {groups.length} 个群，已选 {checked.size} 个
          {query.trim() ? `，筛出 ${filtered.length} 个` : ''}。
          <span className="ml-1 text-xs text-[var(--color-muted)]/70">
            全选 = 不限制（拉全部群，LLM 费用高）
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleAll}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--color-brand-blue)] transition-colors hover:bg-sky-50 cursor-pointer"
          >
            {filtered.length > 0 && filtered.every((g) => checked.has(String(g.groupCode)))
              ? '全不选'
              : '全选'}
          </button>
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncing || saving}
            title="按已保存的白名单立即拉一轮，未点保存的勾选不生效"
            className="rounded-full border border-[var(--color-brand-blue)] px-4 py-2 text-sm font-medium text-[var(--color-brand-blue)] transition duration-200 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {syncing ? '拉取中...' : '立即拉取'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || syncing}
            className="rounded-full bg-[var(--color-brand-blue)] px-4 py-2 text-sm font-medium text-white transition duration-200 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {saving ? '保存中...' : '保存'}
          </button>
        </div>
      </div>

      <div className="relative mt-3">
        <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索群名或群号"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-[var(--color-brand-purple)] focus:bg-white focus:shadow-[0_0_0_3px_rgba(147,109,255,0.15)]"
        />
      </div>

      {result && (
        <p
          className={`mt-3 text-sm ${result.success ? 'text-emerald-600' : 'text-red-500'}`}
          role="status"
        >
          {result.message}
        </p>
      )}

      <ul className="mt-2 divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <li className="px-1 py-6 text-center text-sm text-[var(--color-muted)]">
            没有匹配的群
          </li>
        ) : null}
        {filtered.map((g) => {
          const code = String(g.groupCode);
          return (
            <li key={code}>
              <label className="flex cursor-pointer items-center gap-3 px-1 py-2.5 transition-colors hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={checked.has(code)}
                  onChange={() => toggle(code)}
                  className="h-4 w-4 accent-[var(--color-brand-blue)]"
                />
                <span className="min-w-0 flex-1 truncate text-sm text-[var(--color-charcoal)]">
                  {g.groupName || `群 ${code}`}
                </span>
                <span className="shrink-0 text-xs text-[var(--color-muted)]">{code}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </SurfaceCard>
    </div>
  );
}

function LastSyncCard({ running, last }: { running: boolean; last: QceLastSync | null }) {
  const timeLabel = last?.finishedAt
    ? `${formatPostTime(new Date(last.finishedAt))}（${new Date(last.finishedAt).toLocaleString('zh-CN', { hour12: false })}）`
    : '尚未拉取';

  return (
    <SurfaceCard hover={false}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">上一轮拉取</h2>
        {running ? (
          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-[var(--color-brand-blue)]">
            正在拉取…
          </span>
        ) : last ? (
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              last.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
            }`}
          >
            {last.ok ? '成功' : '失败 / 跳过'}
          </span>
        ) : null}
      </div>

      <dl className="mt-3 grid gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-xs text-[var(--color-muted)]">时间</dt>
          <dd className="mt-0.5 text-sm text-[var(--color-charcoal)]">{timeLabel}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--color-muted)]">拉取消息</dt>
          <dd className="mt-0.5 text-sm text-[var(--color-charcoal)]">
            {last ? `${last.messageCount} 条` : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--color-muted)]">插入二手帖</dt>
          <dd className="mt-0.5 text-sm text-[var(--color-charcoal)]">
            {last ? `${last.inserted} 条` : '—'}
          </dd>
        </div>
      </dl>

      {last?.message ? (
        <p className={`mt-3 text-sm ${last.ok ? 'text-[var(--color-muted)]' : 'text-red-500'}`}>
          {last.message}
        </p>
      ) : null}

      {last && last.groups.length > 0 ? (
        <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100">
          {last.groups.map((g) => (
            <li key={g.groupCode} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 truncate text-[var(--color-charcoal)]">
                {g.groupName || `群 ${g.groupCode}`}
                <span className="ml-2 text-xs text-[var(--color-muted)]">{g.groupCode}</span>
              </span>
              <span className="shrink-0 text-xs text-[var(--color-muted)]">{g.messageCount} 条</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-[var(--color-muted)]">暂无群聊明细</p>
      )}
    </SurfaceCard>
  );
}
