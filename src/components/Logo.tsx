import Image from 'next/image'

// Source JPEG is 1024×1024 with ~30% white padding on all sides.
// With object-cover the image renders at render_size × render_size (capped by container width).
// Logo content occupies Y 30%–70% of the original → 40% of render height.
// Container must satisfy: height ≥ 0.4 × width  →  h-16 (64px) w-40 (160px): 64 = 0.4×160 ✓
// object-center shows Y 48–112px of the 160px render; content is exactly Y 48–112px → zero crop.
export default function Logo({ className }: { className?: string }) {
  return (
    <div className={`relative h-16 w-40 overflow-hidden shrink-0 ${className ?? ''}`}>
      <Image
        src="/logo.jpeg"
        alt="EasyMeet"
        fill
        className="object-cover object-center"
        priority
      />
    </div>
  )
}
