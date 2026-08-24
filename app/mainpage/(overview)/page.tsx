import localFont from 'next/font/local'
import { handleUpdateDatabase } from "@/app/lib/actions"

const myFont = localFont({
  src: '../../庞门正道粗书体6.0.ttf'
})

export default function Page() {
  return (
    <main>
      <h1 className={`${myFont.className} text-5xl mb-40`}>主页面</h1>
      <button className="bg-brand-blue rounded-full px-4 py-2 text-white cursor-pointer hover:shadow-lg transition duration-300 hover:scale-110"
        onClick={handleUpdateDatabase}>
        更新数据库
      </button>
    </main>
  )
}