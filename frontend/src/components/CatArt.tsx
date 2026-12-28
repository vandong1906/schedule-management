const FUR = '#e8913a';
const STRIPE = '#b9651b';
const PINK = '#f7b9a4';
const INK = '#2a1a10';

function CatHead() {
  return (
    <g>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M3 -9 L9.5 -17 Q12 -19 12.6 -16 L14 -2 Z" fill={FUR} />
          <path d="M6.5 -9.5 L10.6 -14.4 L11.6 -6 Z" fill={PINK} />
        </g>
      ))}
      <ellipse rx="14.5" ry="11.5" fill={FUR} />
      <path
        d="M0 -11 V-6.5 M-4 -10.5 L-3.4 -7.2 M4 -10.5 L3.4 -7.2"
        stroke={STRIPE}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <g className="cat-eyes">
        {[-6, 6].map((x) => (
          <g key={x} transform={`translate(${x} 1)`}>
            <circle r="3.4" fill="#fff" />
            <circle r="2.7" fill={INK} />
            <circle cx="0.9" cy="-1" r="0.9" fill="#fff" />
          </g>
        ))}
      </g>
      <path d="M-1.5 4 H1.5 L0 5.7 Z" fill="#d9626b" />
      <path
        d="M-2.8 6.6 Q-1.4 8.2 0 6.4 Q1.4 8.2 2.8 6.6"
        fill="none"
        stroke={INK}
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </g>
  );
}

export function WalkingCat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" aria-hidden className={className}>
      <ellipse cx="33" cy="45" rx="22" ry="2.5" fill="#000" opacity="0.12" />
      <path
        className="cat-tail"
        style={{ transformOrigin: '14px 28px' }}
        d="M14 28 C4 27 5 16 8 9"
        fill="none"
        stroke={FUR}
        strokeWidth="5"
        strokeLinecap="round"
      />
      {[17, 38, 23, 44].map((x, i) => (
        <path
          key={x}
          className={i % 3 === 0 ? 'cat-leg' : 'cat-leg cat-leg-back'}
          style={{ transformOrigin: `${x}px 32px` }}
          d={`M${x} 32 V42`}
          stroke={i < 2 ? STRIPE : FUR}
          strokeWidth="6"
          strokeLinecap="round"
        />
      ))}
      <rect x="11" y="20" width="38" height="17" rx="8.5" fill={FUR} />
      <path
        d="M20 20.5 V26 M26 20 V26.5 M32 20 V26"
        stroke={STRIPE}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <g transform="translate(47 19)">
        <CatHead />
      </g>
    </svg>
  );
}

export function SittingCat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" aria-hidden className={className}>
      <ellipse cx="34" cy="45" rx="19" ry="2.5" fill="#000" opacity="0.12" />
      <path
        className="cat-tail"
        style={{ transformOrigin: '42px 41px' }}
        d="M40 41 C52 43 56 36 54 28"
        fill="none"
        stroke={FUR}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M21 45 Q17 26 32 24 Q47 26 43 45 Q32 47 21 45 Z" fill={FUR} />
      <path d="M29 39 V44 M35 39 V44" stroke={STRIPE} strokeWidth="1.4" strokeLinecap="round" />
      <g transform="translate(32 19)">
        <CatHead />
      </g>
    </svg>
  );
}

export function PeekingCat({ className }: { className?: string }) {
  return (
    <svg viewBox="-16 -20 32 32" aria-hidden className={className}>
      <CatHead />
    </svg>
  );
}

export function Yarn({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 20" aria-hidden className={className}>
      <path
        d="M10 18 Q18 15 24 17.5 T33 16"
        fill="none"
        stroke="#c23b52"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <g className="cat-yarn" style={{ transformOrigin: '10px 10px' }}>
        <circle cx="10" cy="10" r="8.5" fill="#c23b52" />
        <path
          d="M3 7 Q10 3 17 7 M2 11 Q10 7 18 11 M3.5 15 Q10 11 16.5 15"
          fill="none"
          stroke="#8f2438"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
