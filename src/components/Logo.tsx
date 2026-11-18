import logo from '../assets/logo.png'

/** Krushna Enterprises logo (peacock feather and flute) on a light tile so it reads in both themes. */
export default function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#fbf8f1] ring-1 ring-black/5" style={{ width: size, height: size }}>
      <img src={logo} alt="Krushna Enterprises" className="object-contain" style={{ width: size * 0.82, height: size * 0.82 }} />
    </span>
  )
}
