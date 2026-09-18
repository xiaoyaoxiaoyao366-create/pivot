import { watch } from "chokidar";
import { spawn } from "node:child_process";
import { unlink } from "node:fs/promises";
import path from "node:path";

const DIR = path.join(process.cwd(), "qce-exports", "scheduled-exports");

function runImport(filePath: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(
      "pnpm",
      ["import:second-hand", "--", filePath],
      { cwd: process.cwd(), stdio: "inherit", shell: true },
    );
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`退出码 ${code}`)),
    );
  });
}

export function startQceIngest() {
  const watcher = watch(DIR, {
    ignoreInitial: false,
    awaitWriteFinish: { stabilityThreshold: 2000, pollInterval: 200 },
  });

  watcher.on("add", async (filePath) => {
    if (!filePath.endsWith(".json")) return;
    try {
      await runImport(filePath);
      await unlink(filePath);
      console.log("已入库并删除", filePath);
    } catch (err) {
      console.error("入库失败，文件保留", filePath, err);
    }
  });
}