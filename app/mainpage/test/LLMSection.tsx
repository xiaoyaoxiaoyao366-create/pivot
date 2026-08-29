'use client';

import { chat } from './LLMaction';
import { useActionState } from 'react'

export default function LLMSection() {
  const [data, formAction, isPending] = useActionState(chat, '');

  return (
    <>
      <form action={formAction}>
        <input
          placeholder="请输入"
          className="border"
          name="message"
        />
        <button
          className="bg-black cursor-pointer text-white px-2 py-1 rounded-full"
        >
          {isPending ? "生成中" : "生成"}
        </button>
        <p>{data}</p>
      </form>
    </>
  );
}
