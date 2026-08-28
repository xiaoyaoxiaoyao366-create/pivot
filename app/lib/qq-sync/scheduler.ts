import { runQqSync } from './collector';

/**
 * 定时调度器：在 Next.js 服务进程内以 setInterval 每 30 分钟运行一次采集。
 * 由 instrumentation.ts 的 register() 在服务启动时调用（仅 Node.js 运行时）。
 *
 * 环境变量：
 *   QQ_SYNC_ENABLED  设为 'false' 可整体关闭定时任务
 *   QQ_SYNC_INTERVAL_MS  轮询间隔，默认 30 分钟（主要用于测试）
 */

const INTERVAL_MS = Number(process.env.QQ_SYNC_INTERVAL_MS) || 30 * 60 * 1000;

export function startQqSyncScheduler(): void {
  // 开发热重载会把 register() 执行多次，用全局标记保证只挂一个定时器
  const globalRef = globalThis as typeof globalThis & {
    __qqSyncSchedulerStarted?: boolean;
  };
  if (globalRef.__qqSyncSchedulerStarted) return;
  globalRef.__qqSyncSchedulerStarted = true;

  // 启动 20 秒后先跑一次，之后按固定间隔运行
  const firstRun = setTimeout(() => {
    runQqSync().catch((error) => console.error('[qq-sync] 首次运行失败:', error));
  }, 20_000);
  firstRun.unref?.();

  const timer = setInterval(() => {
    runQqSync().catch((error) => console.error('[qq-sync] 定时运行失败:', error));
  }, INTERVAL_MS);
  timer.unref?.();

  console.log(`[qq-sync] 定时任务已启动，每 ${Math.round(INTERVAL_MS / 60_000)} 分钟同步一次 QQ 群聊`);
}
