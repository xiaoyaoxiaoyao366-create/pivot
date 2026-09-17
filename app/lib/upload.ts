import crypto from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AVATAR_MIME_TO_EXT, firstIssueMessage, postImagesSchema } from '@/app/lib/validations';

// 拼接图片存放目录
const POST_IMAGES_ROOT = path.join(process.cwd(), 'public', 'posts');

/**
 * 帖子图片落盘：写入 public/posts/<uuid>/<序号>.<扩展名>，返回可公开访问的路径数组。
 * 与 changeAvatar 同源（Zod 已在外层校验过文件）；中途失败时清理已写文件，避免留半成品。
 */
export async function savePostImages(files: File[]): Promise<string[]> {
  if (files.length === 0) return [];

  // 生成一个随机的UUID来存放图片路径的文件夹名
  const dirName = crypto.randomUUID();
  // 拼接图片路径
  const dirPath = path.join(POST_IMAGES_ROOT, dirName);
  // 存放写入的图片路径
  const written: string[] = [];

  try {
    // 创建图片存放目录
    await mkdir(dirPath, { recursive: true });
    // 遍历图片文件
    // 需要首先使用files.entries来获取整个数组，然后使用解构赋值来获取索引和文件
    for (const [index, file] of files.entries()) {
      // 将文件类型解析出来
      const ext = AVATAR_MIME_TO_EXT[file.type as keyof typeof AVATAR_MIME_TO_EXT];
      // 拼接文件名
      const fileName = `${index}.${ext}`;
      // 将file解析为二进制数据，变成缓冲区，然后写入文件
      await writeFile(path.join(dirPath, fileName), Buffer.from(await file.arrayBuffer()));
      // 记录写入的图片路径
      written.push(`/posts/${dirName}/${fileName}`);
    }
    // 返回写入的图片路径
    return written;
    // 如果出现错误，就删除已经写入的文件
  } catch (error) {
    await Promise.all(
      written.map((publicPath) =>
        unlink(path.join(process.cwd(), 'public', publicPath)).catch(() => undefined),
      ),
    );
    throw error;
  }
}

/** 删除一组已落盘的帖子图片（insert 失败等回滚场景用） */
// 输入public路径下的相对路径，就可以删除文件
export async function removePostImages(publicPaths: string[]): Promise<void> {
  await Promise.all(
    publicPaths.map((publicPath) =>
      unlink(path.join(process.cwd(), 'public', publicPath)).catch(() => undefined),
    ),
  );
}

/**
 * 从表单里取出图片并落盘，返回可入库的 imgs_url（JSON 数组字符串）。
 * 无图时 imgsUrl 为 null；校验失败返回错误消息。落盘成功后的 insert 失败由调用方用 removePostImages 回滚。
 */
export async function savePostImagesFromForm(
  formData: FormData,
  // 成功的时候返回一个boolean和图片路径字符串，失败返回boolean和错误消息
): Promise<{ ok: true; imgsUrl: string | null } | { ok: false; message: string }> {
  const files = formData
    .getAll('images')
    .filter((value): value is File => value instanceof File && value.size > 0);
  // 没有上传图片，返回ok和空的imgUrl
  if (files.length === 0) return { ok: true, imgsUrl: null };

  // 安全验证
  const parsed = postImagesSchema.safeParse(files);
  if (!parsed.success) {
    return { ok: false, message: firstIssueMessage(parsed.error, '图片不合法') };
  }

  const paths = await savePostImages(parsed.data);
  return { ok: true, imgsUrl: JSON.stringify(paths) };
}
