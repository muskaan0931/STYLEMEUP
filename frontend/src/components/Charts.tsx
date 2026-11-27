interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

export function BarChart({ data, max, unit = '' }: { data: BarDatum[]; max?: number; unit?: string }) {
  const maxVal = max ?? Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="space-y-3">
      {data.map((d) => {
        const pct = (d.value / maxVal) * 100;
        return (
          <div key={d.label}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm text-charcoal-600">{d.label}</span>
              <span className="text-sm font-semibold text-charcoal-700">
                {d.value}
                {unit}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-ivory-200 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${pct}%`,
                  backgroundColor: d.color ?? '#859578',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({ data, size = 160 }: { data: DonutSlice[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const stroke = 22;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-6 flex-wrap">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f4f0e6" strokeWidth={stroke} />
          {data.map((d, i) => {
            const len = (d.value / total) * c;
            const seg = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={d.color}
                strokeWidth={stroke}
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                style={{ transition: 'stroke-dasharray 0.8s ease' }}
              />
            );
            offset += len;
            return seg;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-serif text-2xl font-semibold text-charcoal-700">{total}</span>
          <span className="text-[10px] uppercase tracking-wider text-taupe-400">items</span>
        </div>
      </div>
      <div className="space-y-2 flex-1 min-w-[140px]">
        {data.map((d) => (
          <div key={d.label} className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
            <span className="text-sm text-charcoal-600 flex-1">{d.label}</span>
            <span className="text-sm font-semibold text-charcoal-700">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
