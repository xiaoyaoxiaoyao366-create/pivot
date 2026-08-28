/**
 * Next.js instrumentation：服务实例启动时执行一次。
 * 在 Node.js 运行时里启动 QQ 群聊同步定时任务（每 30 分钟）。
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.QQ_SYNC_ENABLED === 'false') return;

  const { startQqSyncScheduler } = await import('./app/lib/qq-sync/scheduler');
  startQqSyncScheduler();
}
