import './LLMSection.css';

const rows = [
  { id: 'default', label: 'default', state: 'default', extra: '' },
  { id: 'hover', label: 'hover', state: 'default', extra: 'is-hover' },
  { id: 'focus', label: 'focus', state: 'default', extra: 'is-focus' },
  { id: 'active', label: 'active', state: 'default', extra: 'is-active' },
  { id: 'disabled', label: 'disabled', state: 'default', extra: 'is-disabled' },
  { id: 'loading', label: 'loading', state: 'loading', extra: '' },
  { id: 'error', label: 'error', state: 'error', extra: 'is-error' },
  { id: 'success', label: 'success', state: 'success', extra: '' },
] as const;

export default function LLMSectionPreview() {
  return (
    <div className="llm-preview">
      <p className="llm-preview__title">LLMSection — 8 states</p>
      {rows.map((row) => {
        const pending = row.state === 'loading';
        const reply =
          row.state === 'success'
            ? '你好！'
            : pending
              ? '正在生成…'
              : '尚无回复';
        return (
          <div key={row.id} className="llm-preview__row">
            <p className="llm-preview__label">{row.label}</p>
            <section className="llm" data-state={row.state}>
              <div className="llm__form">
                <label className="llm__label" htmlFor={`preview-${row.id}`}>
                  消息
                </label>
                <div className="llm__row">
                  <div className="llm__field">
                    <textarea
                      id={`preview-${row.id}`}
                      name="message"
                      readOnly
                      rows={4}
                      className={`llm__input ${row.extra}`}
                      placeholder="要发给 DeepSeek 的内容"
                      defaultValue={row.state === 'success' ? '用一句很短的话问好。' : ''}
                      disabled={row.extra.includes('is-disabled')}
                      aria-invalid={row.state === 'error'}
                    />
                  </div>
                  <button
                    type="button"
                    className={`llm__btn ${row.extra}`}
                    disabled={pending || row.extra.includes('is-disabled')}
                    aria-disabled={pending || row.extra.includes('is-disabled')}
                  >
                    {pending ? <span className="llm__spin" aria-hidden="true" /> : null}
                    {pending ? '生成中' : '生成'}
                  </button>
                </div>
                <p className="llm__hint">
                  {row.state === 'error'
                    ? '消息不能为空。写一句内容后再生成。'
                    : '输入消息，获取 DeepSeek 的回复'}
                </p>
                <div className="llm__reply">
                  <p className="llm__reply-kicker">回复</p>
                  <p
                    className="llm__reply-body"
                    data-empty={row.state === 'success' ? 'false' : 'true'}
                  >
                    {reply}
                  </p>
                </div>
              </div>
            </section>
          </div>
        );
      })}
    </div>
  );
}
