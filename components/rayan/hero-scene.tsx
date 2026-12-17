/* خريطة شبكة التوصيل في الواجهة: مدن تنبض وخطوط مسارات وشاحنات تتحرك عليها */
const truck = (
  <g transform="translate(-17,-12) scale(.55)">
    <rect x="2" y="6" width="36" height="24" rx="4" fill="#fffdf8" stroke="#0b2540" strokeWidth="2.5" />
    <path d="M38 12h13l9 9v9H38z" fill="#14456b" stroke="#0b2540" strokeWidth="2.5" strokeLinejoin="round" />
    <circle cx="16" cy="32" r="5" fill="#0b2540" />
    <circle cx="48" cy="32" r="5" fill="#0b2540" />
    <path d="M10 14h20M10 20h14" stroke="#c9ae66" strokeWidth="2.5" strokeLinecap="round" />
  </g>
)

const nodes = [
  { x: 262, y: 190, t: "عمّان", tx: 276, ty: 178, d: 0 },
  { x: 122, y: 160, t: "رام الله", tx: 64, ty: 150, d: -0.6 },
  { x: 128, y: 228, t: "القدس", tx: 140, ty: 246, d: -1.2 },
  { x: 225, y: 62, t: "إربد", tx: 238, ty: 58, d: -0.3 },
  { x: 250, y: 390, t: "العقبة", tx: 150, ty: 394, d: -1.8 },
  { x: 48, y: 250, t: "غزة", tx: 58, ty: 270, d: -0.9 },
]

export function HeroScene() {
  return (
    <div className="b1-scene" aria-hidden="true">
      <div className="b1-grid-bg" />
      <svg className="b1-map" viewBox="0 0 400 420">
        <defs>
          <path id="b1r1" d="M262 190 Q200 150 122 160" />
          <path id="b1r2" d="M262 190 Q210 230 128 228" />
          <path id="b1r3" d="M262 190 Q300 280 250 390" />
          <path id="b1r4" d="M262 190 Q250 110 225 62" />
          <path id="b1r5" d="M122 160 Q80 200 48 250" />
        </defs>
        <g className="b1-route">
          {["b1r1", "b1r2", "b1r3", "b1r4", "b1r5"].map((id) => (
            <use key={id} href={`#${id}`} />
          ))}
        </g>
        {nodes.map((n) => (
          <g className="b1-node" key={n.t}>
            <circle className="p" cx={n.x} cy={n.y} r="5" style={{ animationDelay: `${n.d}s` }} />
            <circle className="c" cx={n.x} cy={n.y} r="5.5" />
            <text x={n.tx} y={n.ty}>{n.t}</text>
          </g>
        ))}
        {[
          ["b1r1", "5s", "0s"],
          ["b1r2", "6s", "-2s"],
          ["b1r3", "8s", "-1s"],
          ["b1r4", "5.5s", "-3s"],
        ].map(([id, dur, begin]) => (
          <g key={id}>
            {truck}
            <animateMotion dur={dur} begin={begin} repeatCount="indefinite">
              <mpath href={`#${id}`} />
            </animateMotion>
          </g>
        ))}
      </svg>
      <div className="b1-chip b1c1"><span className="d">✓</span><div>تم التسليم<small>رام الله</small></div></div>
      <div className="b1-chip b1c2"><span className="d" style={{ background: "#fdf1d2", color: "#8a6410" }}>⏱</span><div>في الطريق<small>تتبع مباشر</small></div></div>
      <div className="b1-chip b1c3"><span className="d" style={{ background: "#e3eefa", color: "#14456b" }}>📦</span><div>طرد جديد<small>عمّان</small></div></div>
    </div>
  )
}
