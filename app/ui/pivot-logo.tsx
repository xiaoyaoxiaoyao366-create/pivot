import Image from 'next/image'
import Link from 'next/link';
import localFont from 'next/font/local'

const myFont = localFont({
  src: '../庞门正道粗书体6.0.ttf'
})

interface PivotLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export default function PivotLogo({ size = 'md' }: PivotLogoProps) {
  const sizeMap = {
    sm: { img: 36, text: 'text-3xl' },
    md: { img: 50, text: 'text-5xl' },
    lg: { img: 64, text: 'text-6xl' },
  };

  const { img, text } = sizeMap[size];

  return (
    <Link
      href="/mainpage"
      className="cursor-pointer flex flex-row items-center gap-3 leading-none whitespace-nowrap">
      <Image
        src="/logo.png"
        width={img}
        height={img}
        alt="Logo of the website"
        priority
      />
      <p className={`${myFont.className} ${text} text-brand-purple`}>源枢</p>
    </Link>
  )
}