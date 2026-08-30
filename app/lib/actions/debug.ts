'use server';

import fs from 'fs';
import path from 'path';
import dayjs from 'dayjs';

export async function handleLearnMessages() {
  try {
    const filePath = path.join(process.cwd(), 'app', 'lib', 'example.json');
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const messages = data.messages;

    let count = 0;
    messages.forEach((msg: any) => {
      if (msg.system === false && msg.type !== 'forward'
        && msg.type === 'reply'
      ) {
        count++;
        console.log(`【${msg.sender.name}】 ${msg.content.text}`);
      }
    });
    console.log('↓Count');
    console.log(count);

    return data;
  } catch (error) {
    console.error('后端错误:', error);
    throw new Error('无法更新！');
  }
}
