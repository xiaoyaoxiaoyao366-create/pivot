"use client";
import Link from 'next/link';
import { useState } from "react";
import { getDeveloperInfo } from "@/app/lib/actions";
import localFont from 'next/font/local'
import Image from 'next/image';

const myFont = localFont({
  src: './庞门正道粗书体6.0.ttf'
})

export default function Home() {
  const [info, setInfo] = useState("");

  async function handleClick() {
    if (!info) {
      const result = await getDeveloperInfo();
      setInfo(result)
    } else {
      setInfo("")
    }
  }
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-white font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-center py-32 px-16 bg-white dark:bg-black">
        <div className="text-center">
          <Link
            href="/mainpage">
            <Image
              src="/logo.png"
              width={160}
              height={160}
              className="mx-auto"
              alt="Logo of the website"
            />
          </Link>
          <h1 className={`${myFont.className} text-7xl mb-2 text-center mt-2`} >源枢</h1>
          <p className={`${myFont.className} text-3xl text-center text-gray-500`}>全面信息整合平台</p>
        </div>
        <Link
          href="/login"
          className="bg-black rounded-full text-white px-4 py-2 cursor-pointer mt-4"
        >立即登录
        </Link>

      </main >
      <div className="mb-2 text-center fixed bottom-0 left-0 right-0">
        <button className="bg-black rounded-full text-white px-4 py-2 mb-2 cursor-pointer"
          onClick={handleClick}
        >{info ? "隐藏" : "显示"}开发者信息</button>
        <p>{info}</p>
      </div>
    </div >
  );
}