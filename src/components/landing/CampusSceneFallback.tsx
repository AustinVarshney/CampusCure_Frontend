/** Graceful lightweight SVG/CSS fallback while 3D hydrates or when WebGL is unavailable. */
const CampusSceneFallback = () => (
  <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#07182B] via-[#0c2647] to-[#111d42] p-6 shadow-2xl">
    <div className="cc-grid cc-grid--dark opacity-45" aria-hidden="true" />
    <svg viewBox="0 0 360 240" className="relative h-auto w-full max-w-sm" aria-hidden="true">
      <polygon
        points="180,30 325,115 180,200 35,115"
        fill="rgba(14, 42, 74, 0.88)"
        stroke="rgba(34,211,238,0.4)"
        strokeWidth="1.5"
      />
      <polygon points="150,115 180,132 180,82 150,65" fill="#1d4ed8" />
      <polygon points="210,115 180,132 180,82 210,65" fill="#0f2f57" />
      <polygon points="180,48 210,65 180,82 150,65" fill="#22D3EE" />
      <circle cx="180" cy="40" r="8" fill="#8B5CF6" />
      <circle cx="105" cy="112" r="5" fill="#22D3EE" />
      <circle cx="255" cy="112" r="5" fill="#34D399" />
      <line x1="180" y1="65" x2="105" y2="112" stroke="#22D3EE" strokeDasharray="4 4" />
      <line x1="180" y1="65" x2="255" y2="112" stroke="#34D399" strokeDasharray="4 4" />
    </svg>
  </div>
);

export default CampusSceneFallback;
