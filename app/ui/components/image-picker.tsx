'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';
import {
  AVATAR_MAX_BYTES,
  AVATAR_MIME_TO_EXT,
  MAX_POST_IMAGES,
} from '@/app/lib/validations';

const ACCEPT = Object.keys(AVATAR_MIME_TO_EXT).join(',');

/**
 * 图片选择的表单侧状态：File[] + objectURL 预览 + 客户端预检（数量/大小/格式）。
 * 两个发布表单共用；urls 直接喂给预览卡片的 imgsUrl（JSON.stringify 后）。
 */
export function useImagePicker(maxCount = MAX_POST_IMAGES) {
  const [files, setFiles] = useState<File[]>([]);
  const [notice, setNotice] = useState('');

  const urls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  // 换批/卸载时回收 objectURL，避免内存泄漏
  useEffect(() => {
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [urls]);

  const addFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    if (list.length === 0) return;

    const valid = list.filter((file) => file.type in AVATAR_MIME_TO_EXT);
    if (valid.length < list.length) {
      setNotice('仅支持 JPG / PNG / WebP / GIF 图片');
      return;
    }
    if (valid.some((file) => file.size > AVATAR_MAX_BYTES)) {
      setNotice('单张图片不能超过 2MB');
      return;
    }
    if (files.length + valid.length > maxCount) {
      setNotice(`最多 ${maxCount} 张图片`);
      return;
    }
    setNotice('');
    setFiles((prev) => [...prev, ...valid]);
  };

  const removeAt = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const clear = () => {
    setFiles([]);
    setNotice('');
  };

  return { files, urls, notice, addFiles, removeAt, clear };
}

interface ImagePickerProps {
  picker: ReturnType<typeof useImagePicker>;
}

/** 图片选择区：添加按钮 + 缩略图条（单张移除）+ 计数；文件本身由父表单提交时从 picker.files 重新 append */
export default function ImagePicker({ picker }: ImagePickerProps) {
  const { files, urls, notice, addFiles, removeAt } = picker;
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">
          图片
        </span>
        <span className="text-xs tabular-nums text-slate-400">
          {files.length}/{MAX_POST_IMAGES}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          addFiles(e.target.files ?? []);
          // 允许再次选择同一文件
          e.target.value = '';
        }}
      />

      <div className="flex flex-wrap gap-2">
        {urls.map((url, i) => (
          <div
            key={url}
            className="relative h-20 w-20 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`待上传图片 ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(i)}
              aria-label={`移除第 ${i + 1} 张图片`}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75 cursor-pointer"
            >
              <XMarkIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        {files.length < MAX_POST_IMAGES ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-slate-400 transition-colors hover:border-[var(--color-brand-purple)] hover:text-[var(--color-brand-purple)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)] cursor-pointer"
          >
            <PhotoIcon className="h-6 w-6" />
            <span className="text-xs">添加图片</span>
          </button>
        ) : null}
      </div>

      {notice ? (
        <p className="mt-2 text-sm text-red-500" role="alert">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
