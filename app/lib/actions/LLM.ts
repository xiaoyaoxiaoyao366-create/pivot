'use server';

import OpenAI from 'openai';

export async function isSecondHand(message: string): Promise<string | null> {
  const openai = new OpenAI({
    baseURL: process.env.LLM_BASE_URL,
    apiKey: process.env.LLM_API_KEY,
  });

  const completion = await openai.chat.completions.create({
    messages: [
      {
        role: 'system',
        content:
          `你是一个分类助手，请你判断下面的帖子是否为二手置换类型
          如果为二手置换类型，请输出“1”，否则输出“0”
          `
      },
      { role: 'user', content: message },
    ],
    model: process.env.LLM_MODEL as string,
    stream: false,
  });
  return completion.choices[0].message.content;
}

export async function SorterFormAction(_prev: string, formData: FormData) {
  return (await isSecondHand(formData.get('message') as string)) ?? '';
}