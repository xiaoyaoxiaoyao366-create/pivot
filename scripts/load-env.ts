// 必须在任何读取环境变量的模块（如 app/lib/db）之前被导入，
// 利用 ES 模块按导入顺序执行的特性，先加载 .env.local
try {
  process.loadEnvFile('.env.local');
} catch {
  console.warn('未找到 .env.local，依赖已有环境变量');
}
