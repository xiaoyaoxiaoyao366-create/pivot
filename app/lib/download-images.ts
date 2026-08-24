import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';

interface ImageResource {
  type: string;
  filename: string;
  size: number;
  url: string;
  width: number;
  height: number;
}

interface ImageElement {
  type: string;
  data: {
    filename: string;
    size: number;
    width: number;
    height: number;
  };
}

interface MessageContent {
  text: string;
  elements: ImageElement[];
  resources: ImageResource[];
}

interface Message {
  id: string;
  type: string;
  content: MessageContent;
  sender: {
    name: string;
  };
  time: string;
}

interface ChatData {
  messages: Message[];
}

const QQ_IMAGE_BASE_URL = 'https://gchat.qpic.cn';
const ALTERNATE_BASE_URL = 'https://multimedia.nt.qq.com.cn';

function extractImageMessages(data: ChatData): Message[] {
  const images: Message[] = [];

  function traverseMessages(messages: Message[]) {
    for (const msg of messages) {
      if (msg.type === 'image') {
        images.push(msg);
      }
      // 处理合并转发消息中的嵌套消息
      if (msg.content?.resources) {
        for (const resource of msg.content.resources) {
          if (resource.type === 'image') {
            images.push(msg);
            break;
          }
        }
      }
    }
  }

  traverseMessages(data.messages);
  return images;
}

function downloadFile(url: string, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(outputPath);

    const request = client.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        const redirectUrl = response.headers.location;
        if (redirectUrl) {
          file.close();
          fs.unlinkSync(outputPath);
          downloadFile(redirectUrl, outputPath).then(resolve).catch(reject);
          return;
        }
      }

      if (response.statusCode !== 200) {
        file.close();
        fs.unlinkSync(outputPath);
        reject(new Error(`HTTP ${response.statusCode}: ${url}`));
        return;
      }

      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    });

    request.on('error', (err) => {
      file.close();
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
      }
      reject(err);
    });

    request.setTimeout(30000, () => {
      request.destroy();
      file.close();
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
      }
      reject(new Error(`Timeout: ${url}`));
    });
  });
}

async function downloadImage(resource: ImageResource, outputDir: string, index: number): Promise<boolean> {
  const fullUrl = resource.url.startsWith('http')
    ? resource.url
    : `${QQ_IMAGE_BASE_URL}${resource.url}`;

  const ext = path.extname(resource.filename) || '.jpg';
  const outputPath = path.join(outputDir, `${String(index).padStart(4, '0')}_${resource.filename}`);

  console.log(`[${index}] 下载: ${resource.filename}`);
  console.log(`    URL: ${fullUrl}`);

  try {
    await downloadFile(fullUrl, outputPath);
    const stats = fs.statSync(outputPath);
    console.log(`    ✓ 成功 (${(stats.size / 1024).toFixed(1)} KB)`);
    return true;
  } catch (error) {
    console.log(`    ✗ 失败: ${error instanceof Error ? error.message : String(error)}`);

    // 尝试备用域名
    if (!resource.url.startsWith('http')) {
      const altUrl = `${ALTERNATE_BASE_URL}${resource.url}`;
      console.log(`    尝试备用域名...`);
      try {
        await downloadFile(altUrl, outputPath);
        const stats = fs.statSync(outputPath);
        console.log(`    ✓ 备用域名成功 (${(stats.size / 1024).toFixed(1)} KB)`);
        return true;
      } catch {
        // 备用也失败
      }
    }

    return false;
  }
}

export async function downloadImagesFromJson(
  jsonPath: string,
  outputDir: string = './downloaded_images'
): Promise<void> {
  console.log('=== QQ 聊天记录图片下载工具 ===\n');

  // 读取 JSON
  if (!fs.existsSync(jsonPath)) {
    console.error(`错误: 找不到文件 ${jsonPath}`);
    return;
  }

  const rawData = fs.readFileSync(jsonPath, 'utf-8');
  const data: ChatData = JSON.parse(rawData);

  // 提取图片消息
  const imageMessages = extractImageMessages(data);
  console.log(`找到 ${imageMessages.length} 条图片消息\n`);

  if (imageMessages.length === 0) {
    console.log('没有图片需要下载');
    return;
  }

  // 创建输出目录
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // 收集所有图片资源
  const allResources: { resource: ImageResource; message: Message }[] = [];
  for (const msg of imageMessages) {
    if (msg.content?.resources) {
      for (const resource of msg.content.resources) {
        if (resource.type === 'image') {
          allResources.push({ resource, message: msg });
        }
      }
    }
  }

  console.log(`共 ${allResources.length} 个图片资源\n`);

  // 下载图片
  let success = 0;
  let failed = 0;

  for (let i = 0; i < allResources.length; i++) {
    const { resource } = allResources[i];
    const ok = await downloadImage(resource, outputDir, i + 1);
    if (ok) success++;
    else failed++;
    console.log('');
  }

  console.log('=== 下载完成 ===');
  console.log(`成功: ${success}`);
  console.log(`失败: ${failed}`);
  console.log(`输出目录: ${path.resolve(outputDir)}`);
}

// 如果直接运行此文件
if (require.main === module) {
  const jsonPath = process.argv[2] || path.join(__dirname, 'example.json');
  const outputDir = process.argv[3] || './downloaded_images';

  downloadImagesFromJson(jsonPath, outputDir).catch(console.error);
}