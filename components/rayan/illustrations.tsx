/* رسومات متحركة بسيطة للشحن (الحركة في app/basic1.css) */

export function TruckMini({ className = "b1-tk" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true">
      <g fill="none" strokeLinejoin="round">
        <rect x="2" y="6" width="36" height="24" rx="4" fill="#fffdf8" stroke="#0b2540" strokeWidth="2.5" />
        <path d="M38 12h13l9 9v9H38z" fill="#14456b" stroke="#0b2540" strokeWidth="2.5" />
        <path d="M44 15h6l5 6h-11z" fill="#f3ead4" />
        <circle cx="16" cy="32" r="5" fill="#0b2540" />
        <circle cx="48" cy="32" r="5" fill="#0b2540" />
        <circle cx="16" cy="32" r="2" fill="#f3d98b" />
        <circle cx="48" cy="32" r="2" fill="#f3d98b" />
        <path d="M10 14h20M10 20h14" stroke="#c9ae66" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}

export function IllBox() {
  return (
    <svg className="b1-art b1-box" viewBox="0 0 120 100" aria-hidden="true">
      <path d="M10 40l50 22 50-22v38l-50 20-50-20z" fill="#f3ead4" />
      <path d="M60 62v36" stroke="#c9ae66" strokeWidth="3" />
      <path d="M10 40l50 22 50-22" fill="#fffdf8" stroke="#c9ae66" strokeWidth="2" />
      <g className="b1-lid">
        <path d="M10 40l50-22 50 22-50 22z" fill="#fffdf8" stroke="#c9ae66" strokeWidth="2" />
        <path d="M35 29l50 22" stroke="#c9ae66" strokeWidth="3" />
      </g>
    </svg>
  )
}

export function IllExpress() {
  return (
    <svg className="b1-art" viewBox="0 0 150 100" aria-hidden="true">
      <g className="b1-slines" stroke="#c9ae66" strokeWidth="4" strokeLinecap="round">
        <line x1="110" y1="30" x2="140" y2="30" />
        <line x1="116" y1="50" x2="146" y2="50" />
        <line x1="110" y1="70" x2="136" y2="70" />
      </g>
      <g className="b1-bump">
        <rect x="14" y="24" width="64" height="44" rx="8" fill="#fffdf8" stroke="#0b2540" strokeWidth="3" />
        <path d="M78 36h24l14 16v16H78z" fill="#14456b" stroke="#0b2540" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="34" cy="72" r="9" fill="#0b2540" />
        <circle cx="98" cy="72" r="9" fill="#0b2540" />
        <path className="b1-bolt" d="M52 30l-12 20h14l-6 16 18-24H52l6-12z" fill="#c8102e" />
      </g>
    </svg>
  )
}

export function IllPin() {
  return (
    <svg className="b1-art b1-pin" viewBox="0 0 40 56" aria-hidden="true">
      <ellipse className="b1-pinsh" cx="20" cy="52" rx="10" ry="3" fill="#0b254033" />
      <g className="b1-pinb">
        <path d="M20 2C10 2 3 9 3 18c0 12 17 29 17 29s17-17 17-29C37 9 30 2 20 2z" fill="#c8102e" />
        <circle cx="20" cy="18" r="6" fill="#fffdf8" />
      </g>
    </svg>
  )
}

export function IllOil() {
  return (
    <svg className="b1-art" viewBox="0 0 120 130" aria-hidden="true">
      <defs>
        <clipPath id="b1-oc"><rect x="26" y="26" width="68" height="84" rx="10" /></clipPath>
      </defs>
      <rect x="26" y="26" width="68" height="84" rx="12" fill="#14456b" stroke="#c9ae66" strokeWidth="3" />
      <g clipPath="url(#b1-oc)">
        <path className="b1-wave" d="M10 66q12-10 25 0t25 0 25 0 25 0v50H10z" fill="#f3d98b" opacity=".85" />
      </g>
      <rect x="26" y="40" width="68" height="6" fill="#c9ae66" />
      <rect x="26" y="90" width="68" height="6" fill="#c9ae66" />
      <rect x="48" y="14" width="24" height="14" rx="3" fill="#0b2540" stroke="#c9ae66" strokeWidth="2" />
    </svg>
  )
}

export function IllShop() {
  return (
    <svg className="b1-art" viewBox="0 0 60 56" aria-hidden="true">
      <rect x="8" y="22" width="44" height="30" rx="4" fill="#14456b" />
      <path className="b1-awn" d="M4 22l6-14h40l6 14z" fill="#f3d98b" stroke="#b98a2b" strokeWidth="2" />
      <rect x="24" y="32" width="12" height="20" fill="#fffdf8" />
    </svg>
  )
}

export function IllShield() {
  return (
    <svg className="b1-art" viewBox="0 0 130 110" aria-hidden="true">
      <path d="M12 38l53 22 53-22v36l-53 22-53-22z" fill="#f3ead4" stroke="#c9ae66" strokeWidth="2" />
      <path d="M12 38l53-20 53 20-53 22z" fill="#fffdf8" stroke="#c9ae66" strokeWidth="2" />
      <path d="M40 28l53 22v16" stroke="#c9ae66" strokeWidth="3" fill="none" />
      <g className="b1-shield">
        <path d="M88 54l22 8v18c0 12-9 18-22 24-13-6-22-12-22-24V62z" fill="#0a7d41" stroke="#fffdf8" strokeWidth="3" />
        <path d="M78 80l8 8 14-16" stroke="#fffdf8" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
