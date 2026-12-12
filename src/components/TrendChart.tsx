import { formatRupiah } from "../lib/format";
import { MONTH_SHORT, type TrendPoint } from "../lib/kas";

export default function TrendChart({ data }: { data: TrendPoint[] }) {
  const W = 360;
  const H = 170;
  const padX = 8;
  const padTop = 10;
  const padBottom = 22;
  const innerW = W - padX * 2;
  const innerH = H - padTop - padBottom;
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const groupW = innerW / 12;
  const barW = Math.min(10, groupW / 2 - 2);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Grafik pemasukan dan kas keluar per bulan" className="h-auto w-full">
      <line
        x1={padX}
        x2={W - padX}
        y1={padTop + innerH}
        y2={padTop + innerH}
        stroke="currentColor"
        opacity="0.25"
      />
      {data.map((d, i) => {
        const cx = padX + i * groupW + groupW / 2;
        const hi = (d.income / max) * innerH;
        const he = (d.expense / max) * innerH;
        return (
          <g key={d.month}>
            <rect x={cx - barW - 1} y={padTop + innerH - hi} width={barW} height={hi} rx={2} fill="var(--accent)">
              <title>{`${MONTH_SHORT[i]}: masuk ${formatRupiah(d.income)}`}</title>
            </rect>
            <rect x={cx + 1} y={padTop + innerH - he} width={barW} height={he} rx={2} fill="var(--warn)">
              <title>{`${MONTH_SHORT[i]}: keluar ${formatRupiah(d.expense)}`}</title>
            </rect>
            <text x={cx} y={H - 7} textAnchor="middle" fontSize="8" fill="currentColor" opacity="0.65">
              {MONTH_SHORT[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
