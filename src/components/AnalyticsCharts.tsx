import React, { useState } from 'react';
import { ANALYTICS_SERIES } from '../data/seedData';
import { formatInr } from '../utils/velorixLogic';

export const AnalyticsCharts: React.FC = () => {
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(ANALYTICS_SERIES.length - 1);
  const selected = ANALYTICS_SERIES[selectedDayIndex];

  const totalWeeklyRev = ANALYTICS_SERIES.reduce((sum, d) => sum + d.revenueInr, 0);
  const avgDailyRev = Math.round(totalWeeklyRev / Math.max(1, ANALYTICS_SERIES.length));
  const avgRetention = Math.round(
    ANALYTICS_SERIES.reduce((sum, d) => sum + d.retentionPct, 0) /
      Math.max(1, ANALYTICS_SERIES.length)
  );

  const maxRev = Math.max(...ANALYTICS_SERIES.map((d) => d.revenueInr), 1);
  const maxViewers = Math.max(...ANALYTICS_SERIES.map((d) => d.viewerPeak), 1);

  // Build SVG polyline points for Viewer Peak & Retention
  const chartW = 420;
  const chartH = 160;
  const padX = 24;
  const padY = 18;
  const usableW = chartW - padX * 2;
  const usableH = chartH - padY * 2;

  const viewerPoints = ANALYTICS_SERIES.map((pt, i) => {
    const x = padX + (i / (ANALYTICS_SERIES.length - 1)) * usableW;
    const y = padY + usableH - (pt.viewerPeak / maxViewers) * usableH;
    return { x, y, pt, i };
  });

  const retentionPoints = ANALYTICS_SERIES.map((pt, i) => {
    const x = padX + (i / (ANALYTICS_SERIES.length - 1)) * usableW;
    const y = padY + usableH - (pt.retentionPct / 100) * usableH;
    return { x, y, pt, i };
  });

  const viewerPath = viewerPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const viewerArea = `${viewerPath} L ${viewerPoints[viewerPoints.length - 1].x.toFixed(1)} ${
    chartH - padY
  } L ${viewerPoints[0].x.toFixed(1)} ${chartH - padY} Z`;

  const retentionPath = retentionPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const selectedPoint = viewerPoints[selectedDayIndex];

  return (
    <section
      aria-label="Platform Revenue and Engagement Analytics"
      className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch"
    >
      {/* Revenue Bar Chart */}
      <div className="rounded-xl geist-card p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED]">
              Tournament Revenue & Entry Flow
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5">
              7-day total {formatInr(totalWeeklyRev)} · Daily avg {formatInr(avgDailyRev)}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
              {formatInr(selected.revenueInr)}
            </div>
            <div className="text-xs text-[#666666] dark:text-[#A1A1A1] font-mono tabular-nums">
              {selected.label} · {selected.activePlayers.toLocaleString()} players
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#EBEBEB] dark:border-[#2E2E2E]">
          <div className="relative flex items-stretch">
            {/* Y-axis labels aligned with bar track (excluding top label & bottom day label) */}
            <div
              aria-hidden="true"
              className="w-7 shrink-0 flex flex-col justify-between pt-5 pb-6 text-[10px] font-mono tabular-nums text-[#8F8F8F] dark:text-[#7D7D7D] select-none"
            >
              <span className="leading-none">{Math.round(maxRev / 1000)}k</span>
              <span className="leading-none">{Math.round(maxRev / 2000)}k</span>
              <span className="leading-none">0</span>
            </div>

            <div className="relative flex-1">
              {/* Hairlines aligned to exact bar track (top-5 to bottom-6 = h-32) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-5 bottom-6 flex flex-col justify-between"
              >
                <div className="border-t border-dashed border-[#EBEBEB] dark:border-[#242424]" />
                <div className="border-t border-dashed border-[#EBEBEB] dark:border-[#242424]" />
                <div className="border-t border-[#EBEBEB] dark:border-[#2E2E2E]" />
              </div>

              <div className="relative z-10 grid grid-cols-7 gap-2 items-end">
                {ANALYTICS_SERIES.map((pt, idx) => {
                  const pct = Math.max(14, Math.round((pt.revenueInr / maxRev) * 100));
                  const isSelected = idx === selectedDayIndex;
                  return (
                    <button
                      key={pt.label}
                      type="button"
                      onClick={() => setSelectedDayIndex(idx)}
                      aria-label={`Inspect ${pt.label}: ${formatInr(pt.revenueInr)}`}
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
                        {Math.round(pt.revenueInr / 1000)}k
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

      {/* Viewer Engagement & Retention Chart */}
      <div className="rounded-xl geist-card p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED]">
              Viewer Engagement & Player Retention
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5">
              Peak concurrent stream viewers vs {avgRetention}% 7-day avg retention
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
              {selected.viewerPeak.toLocaleString()} peak
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              {selected.retentionPct}% retention ({selected.label})
            </div>
          </div>
        </div>

        <div className="border-t border-[#EBEBEB] dark:border-[#2E2E2E] pt-3">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-40 overflow-visible text-[#171717] dark:text-[#EDEDED]"
            role="img"
            aria-label="Viewer engagement and retention line chart"
          >
            <defs>
              <linearGradient id="velorixViewerArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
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

            {/* Vertical active day guide */}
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

            <path d={viewerArea} fill="url(#velorixViewerArea)" />
            <path
              d={viewerPath}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={retentionPath}
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />

            {viewerPoints.map((p) => {
              const isSelected = p.i === selectedDayIndex;
              return (
                <g
                  key={p.pt.label}
                  onClick={() => setSelectedDayIndex(p.i)}
                  className="cursor-pointer"
                >
                  <rect
                    x={p.x - 22}
                    y={0}
                    width={44}
                    height={chartH}
                    fill="transparent"
                  />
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
                    cy={retentionPoints[p.i].y}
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
            <span>Monochrome solid: Peak Stream Viewers</span>
            <span>Emerald dashed: Retention %</span>
          </div>
        </div>
      </div>
    </section>
  );
};
