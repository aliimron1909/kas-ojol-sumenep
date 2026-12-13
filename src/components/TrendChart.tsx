import { axisLabel, niceScale } from "../lib/chart";
import { formatRupiah } from "../lib/format";
import { MONTH_NAMES, MONTH_SHORT, type TrendPoint } from "../lib/kas";

export default function TrendChart({ data }: { data: TrendPoint[] }) {
  const W = 360;
  const H = 200;
  const padLeft = 40;
  const padRight = 8;
  const padTop = 12;
  const padBottom = 24;
  const innerW = W - padLeft - padRight;
  const innerH = H - padTop - padBottom;
  const { top, ticks } = niceScale(Math.max(0, ...data.flatMap((d) => [d.income, d.expense])));
  const groupW = innerW / 12;
  const barW = Math.min(11, groupW / 2 - 1.5);
  const y = (v: number) => padTop + innerH - (v / top) * innerH;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Grafik pemasukan dan kas keluar per bulan" className="h-auto w-full">
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={padLeft}
            x2={W - padRight}
            y1={y(t)}
            y2={y(t)}
            stroke="currentColor"
            opacity={t === 0 ? 0.3 : 0.22}
            strokeDasharray={t === 0 ? undefined : "5 4"}
          />
          <text x={padLeft - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="currentColor" opacity="0.7">
            {axisLabel(t)}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = padLeft + i * groupW + groupW / 2;
        const hi = (d.income / top) * innerH;
        const he = (d.expense / top) * innerH;
        const r = Math.min(3, barW / 2);
        return (
          <g key={d.month}>
            {hi > 0 ? (
              <rect x={cx - barW - 0.75} y={y(d.income)} width={barW} height={hi} rx={r} fill="var(--accent)">
                <title>{`${MONTH_NAMES[i]}: masuk ${formatRupiah(d.income)}`}</title>
              </rect>
            ) : null}
            {he > 0 ? (
              <rect x={cx + 0.75} y={y(d.expense)} width={barW} height={he} rx={r} fill="var(--warn)">
                <title>{`${MONTH_NAMES[i]}: keluar ${formatRupiah(d.expense)}`}</title>
              </rect>
            ) : null}
            <text x={cx} y={H - 8} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.7">
              {MONTH_SHORT[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
