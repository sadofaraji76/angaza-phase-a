export default function BrandHeader() {
  return (
    <header style={{
      background: 'linear-gradient(180deg, #0a0b10, #161923)',
      borderBottom: '2px solid #ff1e2d',
      boxShadow: '0 4px 20px rgba(255,30,45,0.35)',
      padding: '12px 16px',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      color: '#fff',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <svg width="42" height="42" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff1e2d" stopOpacity="0.35"/>
            <stop offset="100%" stopColor="#08090d" stopOpacity="0"/>
          </radialGradient>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFD700"/>
            <stop offset="100%" stopColor="#FF8800"/>
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill="#08090d" stroke="url(#goldGrad)" strokeWidth="2.5"/>
        <circle cx="32" cy="32" r="30" fill="url(#glow)"/>
        <path d="M32 12 L36 23 L47 23 L38 30 L41.5 41 L32 34 L22.5 41 L26 30 L17 23 L28 23 Z"
              fill="url(#goldGrad)" stroke="#fff" strokeWidth="0.8"/>
        <rect x="18" y="46" width="28" height="4" rx="2" fill="#ff8800"/>
        <rect x="22" y="52" width="20" height="2" rx="1" fill="#fff" opacity="0.6"/>
        <circle cx="48" cy="16" r="5" fill="#ff1e2d" stroke="#fff" strokeWidth="1.5">
          <animate attributeName="opacity" values="1;0.4;1" dur="1.2s" repeatCount="indefinite"/>
        </circle>
      </svg>
      <div>
        <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 2, color: '#fff', lineHeight: 1 }}>ANGAZA</div>
        <div style={{ fontSize: 10, letterSpacing: 2, color: '#FF8800', fontWeight: 700 }}>LIVE COMMERCE</div>
      </div>
    </header>
  );
}
