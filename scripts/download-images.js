const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { URL } = require('url');

const QQ_IMAGE_BASE_URL = 'https://gchat.qpic.cn';
const ALTERNATE_BASE_URL = 'https://multimedia.nt.qq.com.cn';

// 从环境变量或命令行参数获取 Cookie
const COOKIE = process.env.QQ_COOKIE || '';

function extractImageMessages(data) {
  const images = [];

  function traverseMessages(messages) {
    for (const msg of messages) {
      if (msg.type === 'image') {
        images.push(msg);
      }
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

function downloadFile(url, outputPath, cookie) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const client = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(outputPath);

    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (url.startsWith('https') ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'Referer': 'https://www.qq.com/',
        'Origin': 'https://www.qq.com',
        'Connection': 'keep-alive',
        'Sec-Ch-Ua': '"Not=A?Brand";v="99", "Google Chrome";v="151", "Chromium";v="151"',
        'Sec-Ch-Ua-Mobile': '?0',
        'Sec-Ch-Ua-Platform': '"Windows"',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'cross-site',
      },
    };

    // 如果有 Cookie，添加到请求头
    if (cookie) {
      options.headers['Cookie'] = cookie;
    }

    const request = client.get(options, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        const redirectUrl = response.headers.location;
        if (redirectUrl) {
          file.close();
          if (fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
          }
          downloadFile(redirectUrl, outputPath, cookie).then(resolve).catch(reject);
          return;
        }
      }

      if (response.statusCode !== 200) {
        file.close();
        if (fs.existsSync(outputPath)) {
          fs.unlinkSync(outputPath);
        }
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

async function downloadImage(resource, outputDir, index, cookie) {
  const fullUrl = resource.url.startsWith('http')
    ? resource.url
    : `${QQ_IMAGE_BASE_URL}${resource.url}`;

  const outputPath = path.join(outputDir, `${String(index).padStart(4, '0')}_${resource.filename}`);

  console.log(`[${index}] 下载: ${resource.filename}`);
  console.log(`    URL: ${fullUrl}`);

  try {
    await downloadFile(fullUrl, outputPath, cookie);
    const stats = fs.statSync(outputPath);
    console.log(`    ✓ 成功 (${(stats.size / 1024).toFixed(1)} KB)`);
    return true;
  } catch (error) {
    console.log(`    ✗ 失败: ${error.message}`);

    if (!resource.url.startsWith('http')) {
      const altUrl = `${ALTERNATE_BASE_URL}${resource.url}`;
      console.log(`    尝试备用域名...`);
      try {
        await downloadFile(altUrl, outputPath, cookie);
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

async function downloadImagesFromJson(jsonPath, outputDir) {
  console.log('=== QQ 聊天记录图片下载工具 ===\n');

  if (!COOKIE) {
    console.log('⚠️  警告: 未设置 Cookie，下载可能会失败');
    console.log('   如需设置 Cookie，请使用以下方式之一:');
    console.log('   1. 设置环境变量: set QQ_COOKIE=your_cookie_here');
    console.log('   2. 在脚本中直接修改 COOKIE 变量\n');
  } else {
    console.log('✓ 已设置 Cookie\n');
  }

  if (!fs.existsSync(jsonPath)) {
    console.error(`错误: 找不到文件 ${jsonPath}`);
    process.exit(1);
  }

  const rawData = fs.readFileSync(jsonPath, 'utf-8');
  const data = JSON.parse(rawData);

  const imageMessages = extractImageMessages(data);
  console.log(`找到 ${imageMessages.length} 条图片消息\n`);

  if (imageMessages.length === 0) {
    console.log('没有图片需要下载');
    return;
  }

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const allResources = [];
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

  let success = 0;
  let failed = 0;

  for (let i = 0; i < allResources.length; i++) {
    const { resource } = allResources[i];
    const ok = await downloadImage(resource, outputDir, i + 1, COOKIE);
    if (ok) success++;
    else failed++;
    console.log('');
  }

  console.log('=== 下载完成 ===');
  console.log(`成功: ${success}`);
  console.log(`失败: ${failed}`);
  console.log(`输出目录: ${path.resolve(outputDir)}`);

  if (failed > 0 && !COOKIE) {
    console.log('\n提示: 大部分下载失败可能是因为缺少 Cookie');
    console.log('请从浏览器登录 QQ 后，复制 Cookie 并重新运行');
  }
}

// 主程序
const jsonPath = process.argv[2] || path.join(__dirname, '..', 'app', 'lib', 'example.json');
const outputDir = process.argv[3] || './downloaded_images';

downloadImagesFromJson(jsonPath, outputDir).catch((err) => {
  console.error(err);
  process.exit(1);
});