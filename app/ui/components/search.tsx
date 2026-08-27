'use client';

import { useDebouncedCallback } from 'use-debounce';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';
import { useState, useRef, useEffect } from 'react';

export default function Search({ placeholder }: { placeholder: string }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const query = searchParams.get('query')?.toString() || '';
  const [inputValue, setInputValue] = useState(query);
  const showClear = inputValue.length > 0;

  useEffect(() => {
    setInputValue(query);
    if (inputRef.current) {
      inputRef.current.value = query;
    }
  }, [query]);

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);
    if (term) {
      params.set('query', term);
    } else {
      params.delete('query');
    }
    replace(`${pathname}?${params.toString()}`);
  }, 300);

  const clearSearch = () => {
    setInputValue('');
    if (inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.focus();
    }
    const params = new URLSearchParams(searchParams);
    params.delete('query');
    replace(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="relative min-w-0 flex-1">
      <label className="sr-only" htmlFor="page-search">
        搜索
      </label>
      <div
        className={clsx(
          'group flex h-10 items-center rounded-xl border bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200',
          isFocused
            ? 'border-[var(--color-brand-purple)]/60 bg-white shadow-[0_0_0_3px_rgba(147,109,255,0.12),0_4px_12px_-4px_rgba(147,109,255,0.25)]'
            : 'border-slate-200/80 hover:border-[var(--color-brand-purple)]/25 hover:shadow-[0_2px_8px_-2px_rgba(147,109,255,0.15)]',
        )}
      >
        <MagnifyingGlassIcon
          aria-hidden
          className={clsx(
            'ml-3.5 h-[18px] w-[18px] shrink-0 transition-colors duration-200',
            isFocused
              ? 'text-[var(--color-brand-purple)]'
              : 'text-[var(--color-muted)] group-hover:text-[var(--color-brand-purple)]/70',
          )}
        />
        <input
          ref={inputRef}
          id="page-search"
          type="search"
          placeholder={placeholder}
          defaultValue={query}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => {
            setInputValue(e.target.value);
            handleSearch(e.target.value);
          }}
          className="h-full w-full min-w-0 bg-transparent pl-2.5 pr-2 text-sm text-[var(--color-charcoal)] outline-none placeholder:text-[var(--color-muted)]/70 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        />
        {showClear ? (
          <button
            onClick={clearSearch}
            aria-label="清除搜索"
            className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--color-muted)] transition-colors hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-deep-purple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40"
            type="button"
          >
            <XMarkIcon className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}