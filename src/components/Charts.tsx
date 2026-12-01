import React, { useState } from 'react';
import { formatBRL } from '../utils/formatters';

interface MonthlyPoint {
  competencia: string;
  label: string;
  receitas: number;
  despesas: number;
  resultado: number;
}

export const MonthlyCashflowChart: React.FC<{ data: MonthlyPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1000,
    ...data.map((d) => Math.max(d.receitas, d.despesas))
  );

  const width = 680;
  const height = 240;
  const padLeft = 64;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const groupW = chartW / Math.max(1, data.length);
  const barW = Math.min(18, groupW * 0.32);

  const yPos = (val: number) => padTop + chartH - (val / maxVal) * chartH;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 sm:h-64 overflow-visible"
        role="img"
        aria-label="Gráfico mensal de receitas e despesas"
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const val = maxVal * ratio;
          const y = yPos(val);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono-num"
              >
                {val >= 1000 ? `${Math.round(val / 1000)}k` : Math.round(val)}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = padLeft + i * groupW + groupW / 2;
          const recH = (d.receitas / maxVal) * chartH;
          const despH = (d.despesas / maxVal) * chartH;
          const isHovered = hoveredIdx === i;

          return (
            <g
              key={d.competencia}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <rect
                  x={padLeft + i * groupW + 2}
                  y={padTop}
                  width={groupW - 4}
                  height={chartH}
                  rx="6"
                  className="fill-slate-100 dark:fill-slate-800/60"
                />
              )}
              <rect
                x={cx - barW - 2}
                y={padTop + chartH - recH}
                width={barW}
                height={Math.max(2, recH)}
                rx="3"
                fill="#16A34A"
                opacity={hoveredIdx !== null && !isHovered ? 0.55 : 0.92}
              />
              <rect
                x={cx + 2}
                y={padTop + chartH - despH}
                width={barW}
                height={Math.max(2, despH)}
                rx="3"
                fill="#DC2626"
                opacity={hoveredIdx !== null && !isHovered ? 0.55 : 0.92}
              />
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs">
          <span className="font-semibold text-slate-900 dark:text-white">
            {data[hoveredIdx].label} ({data[hoveredIdx].competencia})
          </span>
          <div className="flex flex-wrap items-center gap-4 font-mono-num">
            <span className="text-green-700 dark:text-green-400">
              Receitas: {formatBRL(data[hoveredIdx].receitas)}
            </span>
            <span className="text-red-600 dark:text-red-400">
              Despesas: {formatBRL(data[hoveredIdx].despesas)}
            </span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              Resultado: {formatBRL(data[hoveredIdx].resultado)}
            </span>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-green-600 inline-block" />
          Receitas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-red-600 inline-block" />
          Despesas
        </span>
      </div>
    </div>
  );
};

interface CategorySlice {
  id: string;
  nome: string;
  cor: string;
  realized: number;
  pct: number;
}

export const CategoryDonutChart: React.FC<{
  items: CategorySlice[];
  totalLabel?: string;
}> = ({ items, totalLabel = 'Total do mês' }) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const total = items.reduce((acc, i) => acc + i.realized, 0);
  const topItems = items.slice(0, 7);

  const radius = 64;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;
  const activeItem = topItems.find((i) => i.id === activeId);

  if (items.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
        Nenhuma despesa registrada neste período para exibir distribuição.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
      <div className="sm:col-span-5 flex justify-center">
        <div className="relative w-44 h-44 flex items-center justify-center">
          <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth={strokeWidth}
            />
            {topItems.map((item) => {
              const frac = total > 0 ? item.realized / total : 0;
              const dash = frac * circumference;
              const offset = -cumulativePct * circumference;
              cumulativePct += frac;
              return (
                <circle
                  key={item.id}
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={item.cor}
                  strokeWidth={activeId === item.id ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  onMouseEnter={() => setActiveId(item.id)}
                  onMouseLeave={() => setActiveId(null)}
                  className="transition-all duration-150 cursor-pointer"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[100px]">
              {activeItem ? activeItem.nome : totalLabel}
            </span>
            <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white mt-0.5">
              {formatBRL(activeItem ? activeItem.realized : total)}
            </span>
          </div>
        </div>
      </div>

      <div className="sm:col-span-7 space-y-2.5">
        {topItems.map((item) => (
          <div
            key={item.id}
            onMouseEnter={() => setActiveId(item.id)}
            onMouseLeave={() => setActiveId(null)}
            className={`flex items-center justify-between gap-3 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer ${
              activeId === item.id ? 'bg-slate-100 dark:bg-slate-800' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: item.cor }}
              />
              <span className="truncate text-slate-700 dark:text-slate-200 font-medium">
                {item.nome}
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono-num shrink-0">
              <span className="text-slate-500 dark:text-slate-400">
                {item.pct.toFixed(1).replace('.', ',')}%
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatBRL(item.realized)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TaxSphereChart: React.FC<{
  municipal: number;
  estadual: number;
  federal: number;
}> = ({ municipal, estadual, federal }) => {
  const max = Math.max(1, municipal, estadual, federal);
  const rows = [
    { label: 'Federal (IRRF, INSS, Tributos)', value: federal, color: '#1D4ED8' },
    { label: 'Estadual (IPVA, Licenciamento, Taxas)', value: estadual, color: '#DC2626' },
    { label: 'Municipal (IPTU, ISS, Taxas)', value: municipal, color: '#475569' },
  ];

  return (
    <div className="space-y-4">
      {rows.map((r) => {
        const pct = Math.min(100, (r.value / max) * 100);
        return (
          <div key={r.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">{r.label}</span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                {formatBRL(r.value)}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: r.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
