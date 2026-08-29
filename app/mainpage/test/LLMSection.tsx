'use client';

import { chat } from './LLMaction';
import { useActionState } from 'react';
import './LLMSection.css';

export default function LLMSection() {
  const [data, sendMessage, isPending] = useActionState(chat, '');
  const state = isPending ? 'loading' : data ? 'success' : 'default';

  return (
    <section className="llm" data-state={state}>
      <form action={sendMessage} className="llm__form">
        <label className="llm__label" htmlFor="llm-message">
          消息
        </label>
        <div className="llm__row">
          <div className="llm__field">
            <input
              id="llm-message"
              name="message"
              type="text"
              className="llm__input"
              placeholder="要发给 DeepSeek 的内容"
              autoComplete="off"
              aria-busy={isPending}
              aria-describedby="llm-hint llm-reply"
            />
          </div>
          <button
            type="submit"
            className="llm__btn"
            disabled={isPending}
            aria-disabled={isPending}
          >
            {isPending ? <span className="llm__spin" aria-hidden="true" /> : null}
            {isPending ? '生成中' : '生成'}
          </button>
        </div>
        <p id="llm-hint" className="llm__hint">
          输入消息，获取 DeepSeek 的回复
        </p>
        <div
          id="llm-reply"
          className="llm__reply"
          aria-live="polite"
          aria-atomic="true"
        >
          <p className="llm__reply-kicker">回复</p>
          <p className="llm__reply-body" data-empty={data ? 'false' : 'true'}>
            {isPending && !data ? '正在生成…' : data || '尚无回复'}
          </p>
        </div>
      </form>
    </section>
  );
}
