import Image from 'next/image'
import Link from 'next/link';
import localFont from 'next/font/local'

const myFont = localFont({
  src: '../庞门正道粗书体6.0.ttf'
})
export default function PivotLogo() {
  return (
    <Link
      href="/mainpage"
      className="cursor-pointer flex flex-row items-center leading-none">
      <Image
        src="/logo.png"
        width={50}
        height={50}
        className="mr-2"
        alt="Logo of the website"
      />
      <p className={`${myFont.className} text-5xl text-brand-pink`}>源枢</p>
    </Link>
  )
}