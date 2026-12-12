import React, { useMemo, useState } from 'react';
import { useVelorixStore } from '../store/useVelorixStore';
import { computeSevenDayAnalytics, formatInr } from '../utils/velorixLogic';

export const AnalyticsCharts: React.FC = () => {
  const { transactions, tournaments } = useVelorixStore();
  const series = useMemo(
    () => computeSevenDayAnalytics(transactions, tournaments),
    [transactions, tournaments]
  );

  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(series.length - 1);
  const selected = series[selectedDayIndex] ?? series[series.length - 1];

  const totalWeeklyVol = series.reduce((sum, d) => sum + d.volumeInr, 0);
  const avgDailyVol = Math.round(totalWeeklyVol / Math.max(1, series.length));
  const totalWeeklyParticipants = series.reduce((sum, d) => sum + d.participantsCount, 0);
  const avgFillRate = Math.round(
    series.reduce((sum, d) => sum + d.fillRatePct, 0) / Math.max(1, series.length)
  );

  const maxVol = Math.max(...series.map((d) => d.volumeInr), 1);
  const maxParticipants = Math.max(...series.map((d) => d.participantsCount), 1);

  const chartW = 420;
  const chartH = 160;
  const padX = 24;
  const padY = 18;
  const usableW = chartW - padX * 2;
  const usableH = chartH - padY * 2;

  const participantPoints = series.map((pt, i) => {
    const x = padX + (i / Math.max(1, series.length - 1)) * usableW;
    const y = padY + usableH - (pt.participantsCount / maxParticipants) * usableH;
    return { x, y, pt, i };
  });

  const fillPoints = series.map((pt, i) => {
    const x = padX + (i / Math.max(1, series.length - 1)) * usableW;
    const y = padY + usableH - (pt.fillRatePct / 100) * usableH;
    return { x, y, pt, i };
  });

  const participantPath = participantPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const participantArea = `${participantPath} L ${participantPoints[
    participantPoints.length - 1
  ].x.toFixed(1)} ${chartH - padY} L ${participantPoints[0].x.toFixed(1)} ${chartH - padY} Z`;

  const fillPath = fillPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const selectedPoint = participantPoints[selectedDayIndex] ?? participantPoints[0];

  const formatYLabel = (val: number) => {
    if (totalWeeklyVol === 0) return '0';
    if (val >= 1000) return `${Math.round(val / 1000)}k`;
    return `${Math.round(val)}`;
  };

  return (
    <section
      aria-label="Platform Revenue and Participation Analytics"
      className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch"
    >
      {/* 7-Day Transaction Volume */}
      <div className="rounded-xl geist-card p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED]">
              Transaction Volume (7 Days)
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5">
              7-day total {formatInr(totalWeeklyVol)} · Daily avg {formatInr(avgDailyVol)}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
              {formatInr(selected?.volumeInr ?? 0)}
            </div>
            <div className="text-xs text-[#666666] dark:text-[#A1A1A1] font-mono tabular-nums">
              {selected?.label} · {selected?.participantsCount ?? 0} slots
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#EBEBEB] dark:border-[#2E2E2E]">
          <div className="relative flex items-stretch">
            <div
              aria-hidden="true"
              className="w-8 shrink-0 flex flex-col justify-between pt-5 pb-6 text-[10px] font-mono tabular-nums text-[#8F8F8F] dark:text-[#7D7D7D] select-none"
            >
              <span className="leading-none">{formatYLabel(maxVol)}</span>
              <span className="leading-none">{formatYLabel(maxVol / 2)}</span>
              <span className="leading-none">0</span>
            </div>

            <div className="relative flex-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-5 bottom-6 flex flex-col justify-between"
              >
                <div className="border-t border-dashed border-[#EBEBEB] dark:border-[#242424]" />
                <div className="border-t border-dashed border-[#EBEBEB] dark:border-[#242424]" />
                <div className="border-t border-[#EBEBEB] dark:border-[#2E2E2E]" />
              </div>

              <div className="relative z-10 grid grid-cols-7 gap-2 items-end">
                {series.map((pt, idx) => {
                  const pct =
                    pt.volumeInr === 0
                      ? 4
                      : Math.max(10, Math.round((pt.volumeInr / maxVol) * 100));
                  const isSelected = idx === selectedDayIndex;
                  return (
                    <button
                      key={pt.dateKey}
                      type="button"
                      onClick={() => setSelectedDayIndex(idx)}
                      aria-label={`Inspect ${pt.label}: ${formatInr(pt.volumeInr)}`}
                      aria-pressed={isSelected}
                      className="group flex flex-col items-center justify-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] dark:focus-visible:ring-[#EDEDED] rounded-md"
                    >
                      <span
                        className={`h-5 flex items-center text-[11px] font-mono tabular-nums transition-opacity ${
                          isSelected
                            ? 'opacity-100 text-[#171717] dark:text-[#EDEDED] font-semibold'
                            : 'opacity-0 group-hover:opacity-100 text-[#666666] dark:text-[#A1A1A1]'
                        }`}
                      >
                        {pt.volumeInr >= 1000
                          ? `${Math.round(pt.volumeInr / 1000)}k`
                          : pt.volumeInr}
                      </span>
                      <div className="w-full flex items-end justify-center h-32 px-1">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full max-w-[34px] rounded-t-md transition-colors duration-150 ${
                            isSelected
                              ? 'bg-[#171717] dark:bg-[#EDEDED]'
                              : 'bg-[#E6E6E6] dark:bg-[#242424] group-hover:bg-[#A8A8A8] dark:group-hover:bg-[#454545]'
                          }`}
                        />
                      </div>
                      <span
                        className={`h-6 flex items-center text-xs font-medium ${
                          isSelected
                            ? 'text-[#171717] dark:text-[#EDEDED] font-semibold'
                            : 'text-[#666666] dark:text-[#A1A1A1]'
                        }`}
                      >
                        {pt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Match Slots & Fill Rate */}
      <div className="rounded-xl geist-card p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED]">
              Match Participation & Slot Fill
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5">
              {totalWeeklyParticipants.toLocaleString()} filled slots · {avgFillRate}% avg fill rate
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
              {(selected?.participantsCount ?? 0).toLocaleString()} slots
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              {selected?.fillRatePct ?? 0}% filled ({selected?.label})
            </div>
          </div>
        </div>

        <div className="border-t border-[#EBEBEB] dark:border-[#2E2E2E] pt-3">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-40 overflow-visible text-[#171717] dark:text-[#EDEDED]"
            role="img"
            aria-label="Match participation and slot fill rate chart"
          >
            <defs>
              <linearGradient id="velorixParticipantsArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            <line
              x1={padX}
              y1={padY}
              x2={chartW - padX}
              y2={padY}
              stroke="currentColor"
              className="text-[#EBEBEB] dark:text-[#242424]"
              strokeDasharray="3 3"
            />
            <line
              x1={padX}
              y1={padY + usableH * 0.5}
              x2={chartW - padX}
              y2={padY + usableH * 0.5}
              stroke="currentColor"
              className="text-[#EBEBEB] dark:text-[#242424]"
              strokeDasharray="3 3"
            />

            <line
              x1={selectedPoint.x}
              y1={padY}
              x2={selectedPoint.x}
              y2={chartH - padY}
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="1"
              strokeDasharray="2 3"
            />

            <path d={participantArea} fill="url(#velorixParticipantsArea)" />
            <path
              d={participantPath}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={fillPath}
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />

            {participantPoints.map((p) => {
              const isSelected = p.i === selectedDayIndex;
              return (
                <g
                  key={p.pt.dateKey}
                  onClick={() => setSelectedDayIndex(p.i)}
                  className="cursor-pointer"
                >
                  <rect x={p.x - 22} y={0} width={44} height={chartH} fill="transparent" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isSelected ? 5 : 3}
                    className={
                      isSelected
                        ? 'fill-[#171717] dark:fill-[#EDEDED] stroke-white dark:stroke-black'
                        : 'fill-[#7D7D7D] dark:fill-[#878787]'
                    }
                    strokeWidth={2}
                  />
                  <circle
                    cx={p.x}
                    cy={fillPoints[p.i].y}
                    r={isSelected ? 4 : 2.5}
                    className={
                      isSelected
                        ? 'fill-emerald-500 stroke-white dark:stroke-black'
                        : 'fill-emerald-500/80 dark:fill-emerald-400/80'
                    }
                    strokeWidth={1.5}
                  />
                  <text
                    x={p.x}
                    y={chartH - 2}
                    textAnchor="middle"
                    className={`text-[10px] font-mono ${
                      isSelected
                        ? 'fill-[#171717] dark:fill-[#EDEDED] font-semibold'
                        : 'fill-[#666666] dark:fill-[#A1A1A1]'
                    }`}
                  >
                    {p.pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="flex items-center justify-between text-xs text-[#666666] dark:text-[#A1A1A1] mt-1">
            <span>Solid: Filled Slots</span>
            <span>Dashed: Slot Fill %</span>
          </div>
        </div>
      </div>
    </section>
  );
};
