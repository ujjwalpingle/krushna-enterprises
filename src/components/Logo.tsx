import { useId } from 'react'

/** Krushna Enterprises mark: peacock feather, flute and sun (redrawn from the original logo). */
export default function Logo({ size = 36 }: { size?: number }) {
  const g = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="-4 -8 72 72" role="img" aria-label="Krushna Enterprises" className="shrink-0">
      <defs><linearGradient id={g} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7c948"/><stop offset="0.55" stopColor="#f08a2c"/><stop offset="1" stopColor="#d9442b"/></linearGradient></defs>
<circle cx="35" cy="37" r="22" fill={`url(#${g})`}/>
<g transform="rotate(-7 32 33)">
<rect x="3" y="29" width="58" height="7" rx="3.5" fill="#7a3a20"/>
<rect x="3" y="29" width="58" height="2.6" rx="1.3" fill="#a5532e"/>
<circle cx="22" cy="33.2" r="1.1" fill="#3d1a0e"/><circle cx="29" cy="33.2" r="1.1" fill="#3d1a0e"/><circle cx="36" cy="33.2" r="1.1" fill="#3d1a0e"/><circle cx="43" cy="33.2" r="1.1" fill="#3d1a0e"/>
</g>
<path d="M22.5 28 C17 33 13 38 10 45" fill="none" stroke="#2c5f38" strokeWidth="2.2" strokeLinecap="round"/>
<g transform="rotate(-24 22 15)">
<g stroke="#2c6a3d" strokeWidth="1.3" strokeLinecap="round"><line x1="10.97" y1="12.62" x2="8.02" y2="12.01"/><line x1="11.62" y1="9.87" x2="8.83" y2="8.56"/><line x1="12.71" y1="7.34" x2="10.23" y2="5.38"/><line x1="14.22" y1="5.15" x2="12.14" y2="2.63"/><line x1="16.06" y1="3.38" x2="14.48" y2="0.41"/><line x1="18.17" y1="2.13" x2="17.14" y2="-1.16"/><line x1="20.44" y1="1.43" x2="20.02" y2="-2.03"/><line x1="22.78" y1="1.33" x2="22.99" y2="-2.16"/><line x1="25.09" y1="1.83" x2="25.91" y2="-1.53"/><line x1="27.26" y1="2.90" x2="28.67" y2="-0.19"/><line x1="29.20" y1="4.51" x2="31.13" y2="1.82"/><line x1="30.83" y1="6.57" x2="33.19" y2="4.41"/><line x1="32.07" y1="8.99" x2="34.76" y2="7.46"/><line x1="32.87" y1="11.69" x2="35.78" y2="10.84"/><line x1="33.03" y1="17.38" x2="35.79" y2="17.92"/><line x1="32.23" y1="20.57" x2="34.79" y2="21.83"/><line x1="30.83" y1="23.43" x2="33.03" y2="25.34"/><line x1="28.90" y1="25.80" x2="30.62" y2="28.24"/><line x1="16.40" y1="26.86" x2="15.00" y2="29.55"/><line x1="14.22" y1="24.85" x2="12.27" y2="27.08"/><line x1="12.50" y1="22.26" x2="10.13" y2="23.90"/><line x1="11.35" y1="19.23" x2="8.69" y2="20.19"/></g>
<ellipse cx="22" cy="15" rx="11.5" ry="14" fill="#2c6a3d"/>
<ellipse cx="22" cy="15" rx="8.3" ry="10.4" fill="#a7cf5f"/>
<ellipse cx="22" cy="15" rx="5.4" ry="7" fill="#2f4f93"/>
<ellipse cx="22" cy="15.5" rx="2.6" ry="3.6" fill="#d9622b"/>
</g>
    </svg>
  )
}
