"use client";
import Link from 'next/link';
import localFont from 'next/font/local'
import Image from 'next/image';

const myFont = localFont({
  src: './庞门正道粗书体6.0.ttf'
})

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-white font-sans dark:bg-black">
      <main className="flex w-full max-w-3xl flex-1 flex-col items-center justify-center bg-white px-6 py-16 dark:bg-black sm:px-16 sm:py-32">
        <div className="text-center">
          <Link href="/mainpage">
            <Image
              src="/logo.png"
              loading="eager"
              width={160}
              height={160}
              className="mx-auto h-24 w-24 sm:h-40 sm:w-40"
              alt="Logo of the website"
            />
          </Link>
          <h1 className={`${myFont.className} mt-2 mb-2 text-center text-5xl sm:text-7xl`}>源枢</h1>
          <p className={`${myFont.className} text-center text-xl text-gray-500 sm:text-3xl`}>全面信息整合平台</p>
        </div>
        <Link
          href="/login"
          className="mt-4 cursor-pointer rounded-full bg-black px-5 py-2.5 text-white"
        >立即登录
        </Link>
      </main>
    </div>
  );
}
