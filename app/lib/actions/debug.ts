'use server';

import fs from 'fs';
import path from 'path';
import dayjs from 'dayjs';

export async function handleUpdateDatabase() {
  try {
    const filePath = path.join(process.cwd(), 'app', 'lib', 'example.json');
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const messages = data.messages;

    let count = 0;
    messages.forEach((msg: { type: string; time: number; sender: { name: string }; content: { text: string } }) => {
      if (msg.type == 'reply') {
        count++;
        console.log(`\n在${dayjs(msg.time).format('YYYY-MM-DD HH:mm:ss')}\n【${msg.sender.name}】 ${msg.content.text}`);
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
