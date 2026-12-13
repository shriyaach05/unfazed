// Layered "paper cut" artwork for the login and register pages: stacked waves with soft
// shadows, and ferns that sway very slowly. Purely decorative.

// One fern frond: a curved stem with paired leaflets that shrink toward the tip.
function Frond({ x, y, angle, length, fill, sway = 0, leaflets = 14 }) {
  const items = [];
  for (let i = 1; i <= leaflets; i++) {
    const t = i / leaflets;
    const py = -t * length;
    const px = Math.sin(t * 2.2) * length * 0.07; // gentle curve of the stem
    const size = (1.15 - t * 0.85) * (length / 11);
    const spread = 62 - t * 26;
    const leaf = 'M0 0 C 8 -9 26 -11 44 0 C 26 9 8 9 0 0 Z';
    items.push(
      <g key={i} transform={`translate(${px} ${py})`}>
        <path d={leaf} transform={`rotate(${-spread}) scale(${size / 11})`} fill={fill} />
        <path d={leaf} transform={`scale(-1 1) rotate(${-spread}) scale(${size / 11})`} fill={fill} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <g className="frond" style={{ animationDelay: `${sway}s` }}>
        <path d={`M0 0 Q ${length * 0.07} ${-length * 0.5} ${Math.sin(2.2) * length * 0.07} ${-length}`} stroke={fill} strokeWidth="5" fill="none" strokeLinecap="round" />
        {items}
      </g>
    </g>
  );
}

const LAYERS = [
  { d: 'M300 0C380 120 200 230 290 340S400 520 330 640 230 800 300 900H800V0Z', fill: '#efecfa' },
  { d: 'M380 0C450 140 290 260 380 380S480 560 410 680 330 820 390 900H800V0Z', fill: '#dcd6f7' },
  { d: 'M460 0C520 150 380 290 470 410S560 590 490 710 430 830 480 900H800V0Z', fill: '#b8aeed' },
  { d: 'M540 0C590 160 470 310 550 430S640 610 570 730 530 850 570 900H800V0Z', fill: '#7d6fdc' },
  { d: 'M620 0C660 170 560 330 630 450S710 630 650 750 620 860 650 900H800V0Z', fill: '#3e32ae' },
];

export default function PaperScene({ className = '' }) {
  return (
    <svg className={`paper-scene ${className}`} viewBox="0 0 800 900" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <filter id="paper-shadow" x="-20%" y="-10%" width="140%" height="120%">
          <feDropShadow dx="-7" dy="5" stdDeviation="8" floodColor="#241f3a" floodOpacity="0.3" />
        </filter>
        <filter id="leaf-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="-3" dy="4" stdDeviation="4" floodColor="#0e0a22" floodOpacity="0.45" />
        </filter>
      </defs>
      {LAYERS.map((l, i) => (
        <path key={i} d={l.d} fill={l.fill} filter="url(#paper-shadow)" />
      ))}
      <g filter="url(#leaf-shadow)">
        <Frond x={470} y={905} angle={28} length={470} fill="#8cc9a9" sway={0} />
        <Frond x={600} y={910} angle={-6} length={640} fill="#d3ebdd" sway={-3} leaflets={16} />
        <Frond x={700} y={905} angle={-34} length={560} fill="#5baa85" sway={-5} />
        <Frond x={790} y={600} angle={-70} length={330} fill="#f8dccb" sway={-2} leaflets={11} />
        <Frond x={560} y={906} angle={-52} length={300} fill="#bfe3ce" sway={-7} leaflets={10} />
      </g>
      <circle cx="690" cy="140" r="46" fill="#f8dccb" opacity="0.95" />
      <circle cx="690" cy="140" r="70" fill="none" stroke="#f8dccb" strokeOpacity="0.25" />
    </svg>
  );
}
