export default function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Krushna Enterprises" className="shrink-0">
      <rect width="48" height="48" rx="10" fill="#4f7f90" />
      <line x1="32.0" y1="17.0" x2="35.5" y2="17.0" stroke="#e9bf6a" strokeWidth="2" strokeLinecap="round" /><line x1="29.66" y1="22.66" x2="32.13" y2="25.13" stroke="#e9bf6a" strokeWidth="2" strokeLinecap="round" /><line x1="18.34" y1="22.66" x2="15.87" y2="25.13" stroke="#e9bf6a" strokeWidth="2" strokeLinecap="round" /><line x1="16.0" y1="17.0" x2="12.5" y2="17.0" stroke="#e9bf6a" strokeWidth="2" strokeLinecap="round" /><line x1="18.34" y1="11.34" x2="15.87" y2="8.87" stroke="#e9bf6a" strokeWidth="2" strokeLinecap="round" /><line x1="24.0" y1="9.0" x2="24.0" y2="5.5" stroke="#e9bf6a" strokeWidth="2" strokeLinecap="round" /><line x1="29.66" y1="11.34" x2="32.13" y2="8.87" stroke="#e9bf6a" strokeWidth="2" strokeLinecap="round" />
      <circle cx="24" cy="17" r="5.2" fill="#e9bf6a" />
      <polygon points="8,43 40,43 36,28 12,28" fill="#fff" />
      <g stroke="#4f7f90" strokeWidth="1.4">
        <line x1="22.7" y1="28" x2="21.3" y2="43" /><line x1="25.3" y1="28" x2="26.7" y2="43" /><line x1="10" y1="35.5" x2="38" y2="35.5" />
      </g>
    </svg>
  )
}
