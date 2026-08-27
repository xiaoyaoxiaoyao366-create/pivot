'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export const TOAST_DURATION_MS = 2000;
export const TOAST_EXIT_MS = 200;
const TYPEWRITER_CHAR_MS = 45;

export function useCopyToast(durationMs = TOAST_DURATION_MS) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const flashToast = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastMessage(message);
    toastTimer.current = setTimeout(() => setToastMessage(null), durationMs);
  };

  return { toastMessage, flashToast, mounted };
}

function useTypewriter(text: string | null, charDelayMs = TYPEWRITER_CHAR_MS) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!text) {
      setDisplayed('');
      setDone(false);
      return;
    }

    setDisplayed('');
    setDone(false);
    let index = 0;
    const timer = setInterval(() => {
      index += 1;
      setDisplayed(text.slice(0, index));
      if (index >= text.length) {
        clearInterval(timer);
        setDone(true);
      }
    }, charDelayMs);

    return () => clearInterval(timer);
  }, [text, charDelayMs]);

  return { displayed, done };
}

interface CopyToastProps {
  message: string | null;
  mounted: boolean;
}

export function CopyToast({ message, mounted }: CopyToastProps) {
  const [visible, setVisible] = useState<{ text: string; exiting: boolean } | null>(null);
  const { displayed, done } = useTypewriter(visible?.text ?? null);

  useEffect(() => {
    if (message) {
      setVisible({ text: message, exiting: false });
      return;
    }

    setVisible((prev) => {
      if (!prev || prev.exiting) return prev;
      return { ...prev, exiting: true };
    });
  }, [message]);

  useEffect(() => {
    if (!visible?.exiting) return;

    const timer = setTimeout(() => setVisible(null), TOAST_EXIT_MS);
    return () => clearTimeout(timer);
  }, [visible?.exiting, visible?.text]);

  if (!mounted || !visible) return null;

  return createPortal(
    <div
      className="pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center"
      aria-live="polite"
      aria-atomic="true"
    >
      <div
        key={visible.text}
        className={`flex flex-col items-center gap-2.5 rounded-xl bg-slate-900/90 px-5 py-4 shadow-lg ${
          visible.exiting ? 'animate-toast-exit' : 'animate-toast-enter'
        }`}
      >
        <div
          className="animate-checkmark-pop flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20"
          aria-hidden
        >
          <svg className="h-6 w-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="min-h-5 text-sm font-medium text-white">
          {displayed}
          {!done && !visible.exiting ? (
            <span className="ml-0.5 inline-block w-0.5 animate-pulse bg-white/80">&nbsp;</span>
          ) : null}
        </p>
      </div>
    </div>,
    document.body,
  );
}
