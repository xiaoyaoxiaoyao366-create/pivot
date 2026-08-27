'use client';

import { useDebouncedCallback } from 'use-debounce';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useState, useRef } from 'react';

export default function Search({ placeholder }: { placeholder: string }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const query = searchParams.get('query')?.toString() || '';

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
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    const params = new URLSearchParams(searchParams);
    params.delete('query');
    replace(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="relative min-w-0 flex-1">
      <div
        className={`
          flex items-center rounded-xl border bg-[#F9FAFB] transition-all duration-200
          ${isFocused
            ? 'border-[#936dff] bg-white shadow-[0_0_0_3px_rgba(147,109,255,0.15)]'
            : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
          }
        `}
      >
        <MagnifyingGlassIcon
          className={`
            ml-3 h-4 w-4 shrink-0 transition-colors duration-200
            ${isFocused ? 'text-[#936dff]' : 'text-[#9CA3AF]'}
          `}
        />
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          defaultValue={query}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full bg-transparent py-2.5 pl-2 pr-3 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF]"
        />
        {query && (
          <button
            onClick={clearSearch}
            className="mr-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E5E7EB] text-[#6B7280] transition-colors hover:bg-[#D1D5DB] hover:text-[#374151]"
            type="button"
          >
            <XMarkIcon className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}