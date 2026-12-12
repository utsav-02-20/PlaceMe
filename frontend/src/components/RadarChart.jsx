export default function RadarChart({ metrics }) {
  if (!metrics) return null;

  const axes = [
    { key: 'skills', label: 'Skills' },
    { key: 'experience', label: 'Experience' },
    { key: 'projects', label: 'Projects' },
    { key: 'education', label: 'Education' },
    { key: 'certifications', label: 'Certifications' },
  ];

  const cx = 140;
  const cy = 130;
  const radius = 85;
  const levels = [25, 50, 75, 100];

  const pointAt = (index, value) => {
    const angle = (-Math.PI / 2) + (2 * Math.PI * index) / axes.length;
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const dataPoints = axes
    .map((a, i) => pointAt(i, metrics[a.key] ?? 0).join(','))
    .join(' ');

  return (
    <svg viewBox="0 0 280 265" style={{ width: '100%', maxWidth: 300, display: 'block', margin: '0 auto' }}>
      {levels.map((lvl) => {
        const pts = axes.map((_, i) => pointAt(i, lvl).join(',')).join(' ');
        return (
          <polygon
            key={lvl}
            points={pts}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1"
          />
        );
      })}

      {axes.map((a, i) => {
        const [x, y] = pointAt(i, 100);
        const [lx, ly] = pointAt(i, 118);
        return (
          <g key={a.key}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="#cbd5e1" strokeWidth="1" />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="11"
              fontWeight="600"
              fill="#0a2540"
            >
              {a.label} ({metrics[a.key] ?? 0})
            </text>
          </g>
        );
      })}

      <polygon
        points={dataPoints}
        fill="rgba(255, 106, 61, 0.24)"
        stroke="#ff6a3d"
        strokeWidth="2.5"
      />

      {axes.map((a, i) => {
        const [px, py] = pointAt(i, metrics[a.key] ?? 0);
        return <circle key={a.key} cx={px} cy={py} r="3.5" fill="#0a2540" />;
      })}
    </svg>
  );
}
