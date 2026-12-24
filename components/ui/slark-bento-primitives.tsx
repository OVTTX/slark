"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useSlarkReducedMotion } from "../hooks/use-slark-reduced-motion";
import "./slark-bento.css";

export type BentoTone = "blue" | "graph" | "pink" | "copper" | "green" | "lime" | "glass";

const DOT_FONT: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  "%": ["11001", "11010", "00100", "00100", "01011", "10011", "00000"],
  "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  ".": ["0", "0", "0", "0", "0", "1", "1"],
  ",": ["00", "00", "00", "00", "00", "01", "10"],
  "—": ["0000", "0000", "0000", "1111", "0000", "0000", "0000"],
  " ": ["00", "00", "00", "00", "00", "00", "00"],
};

export function BentoCard({
  tone = "glass",
  span = "",
  index = 0,
  label,
  className = "",
  children,
}: {
  tone?: BentoTone;
  span?: string;
  index?: number;
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useSlarkReducedMotion();
  return (
    <motion.section
      aria-label={label}
      className={`sfb-card sfb-tone-${tone} ${span} ${className}`}
      initial={reduced ? false : { opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.65,
        delay: reduced ? 0 : Math.min(index * 0.055, 0.35),
        ease: [0.32, 0.72, 0, 1],
      }}
    >
      <div className="sfb-card-bg" aria-hidden="true" />
      <div className="sfb-card-core" aria-hidden="true" />
      {children}
      <div className="sfb-card-rim" aria-hidden="true" />
    </motion.section>
  );
}

export function BentoAnimatedNumber({
  value,
  format = (n: number) => Math.round(n).toLocaleString("pt-BR"),
}: {
  value: number | null | undefined;
  format?: (n: number) => string;
}) {
  const reduced = useSlarkReducedMotion();
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    if (value == null || Number.isNaN(value)) return;
    if (reduced) {
      prev.current = value;
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const from = prev.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 850);
      const next = from + (value - from) * (1 - Math.pow(1 - t, 3));
      prev.current = next;
      setDisplay(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  if (value == null || Number.isNaN(value)) return <span>—</span>;
  return <span aria-label={format(value)}>{format(display)}</span>;
}

export function BentoDotNumber({
  value,
  prefix = "",
  suffix = "",
  pitch = 7,
}: {
  value: number | null | undefined;
  prefix?: string;
  suffix?: string;
  pitch?: number;
}) {
  const reduced = useSlarkReducedMotion();
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    if (value == null || Number.isNaN(value)) return;
    if (reduced) {
      prev.current = value;
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const from = prev.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      const next = Math.round(from + (value - from) * (1 - Math.pow(1 - t, 3)));
      prev.current = next;
      setDisplay(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  const text =
    value == null || Number.isNaN(value)
      ? "—"
      : `${prefix}${display.toLocaleString("pt-BR")}${suffix}`;

  let xOffset = 0;
  const cells: ReactNode[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const glyph = DOT_FONT[ch] || DOT_FONT[" "];
    const cols = glyph[0].length;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < cols; c++) {
        const on = glyph[r][c] === "1";
        cells.push(
          <circle
            key={`${i}-${c}-${r}`}
            cx={(xOffset + c) * pitch + pitch / 2}
            cy={r * pitch + pitch / 2}
            r={pitch * 0.35}
            fill="currentColor"
            opacity={on ? 1 : 0.1}
          />,
        );
      }
    }
    xOffset += cols + 1;
  }

  const width = Math.max(pitch, (xOffset - 1) * pitch);
  const height = 7 * pitch;

  return (
    <svg
      className="sfb-dot-num"
      role="img"
      aria-label={text}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
    >
      {cells}
    </svg>
  );
}

export function BentoHalfGauge({
  percent,
  caption,
  segments,
}: {
  percent: number | null;
  caption: string;
  segments?: { share: number; color: string }[];
}) {
  const reduced = useSlarkReducedMotion();
  const safePercent = percent == null ? 0 : Math.max(0, Math.min(100, percent));
  const totalTicks = 56;
  const activeRatio = safePercent / 100;

  const cumulative: { limit: number; color: string }[] = [];
  if (segments?.length) {
    let acc = 0;
    for (const seg of segments) {
      acc += seg.share;
      cumulative.push({ limit: acc, color: seg.color });
    }
  }

  return (
    <div className="sfb-gauge-wrap">
      <svg
        viewBox="-150 -148 300 162"
        role="img"
        aria-label={percent == null ? caption : `${Math.round(safePercent)}% ${caption}`}
      >
        {Array.from({ length: totalTicks + 1 }, (_, i) => {
          const frac = i / totalTicks;
          const angle = Math.PI + frac * Math.PI;
          const inner = i % 7 === 0 ? 110 : 119;
          const x1 = Math.cos(angle) * 136;
          const y1 = Math.sin(angle) * 136;
          const x2 = Math.cos(angle) * inner;
          const y2 = Math.sin(angle) * inner;

          let stroke = "rgba(255,255,255,0.22)";
          if (segments?.length && percent != null) {
            if (frac <= activeRatio) {
              const scaled = activeRatio > 0 ? frac / activeRatio : 0;
              const match = cumulative.find((c) => scaled <= c.limit) || cumulative[cumulative.length - 1];
              stroke = match?.color || "var(--sfb-c2)";
            }
          } else if (percent != null && frac <= activeRatio) {
            stroke = frac < activeRatio * 0.55 ? "var(--sfb-c2)" : "var(--sfb-c3)";
          }

          return (
            <motion.line
              key={i}
              x1={x1.toFixed(1)}
              y1={y1.toFixed(1)}
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke={stroke}
              strokeWidth={3.2}
              strokeLinecap="round"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduced ? 0 : i * 0.008, duration: 0.28 }}
            />
          );
        })}
        <text
          y={-22}
          textAnchor="middle"
          fontWeight={200}
          fontSize={48}
          fill="#ffffff"
          letterSpacing="-2"
        >
          {percent == null ? "—" : Math.round(safePercent)}
          {percent != null && (
            <tspan fontSize={17} dy={-22} fill="rgba(255,255,255,0.6)">
              %
            </tspan>
          )}
        </text>
        <text
          y={2}
          textAnchor="middle"
          fontSize={11.5}
          fontWeight={500}
          fill="rgba(255,255,255,0.52)"
        >
          {caption}
        </text>
      </svg>
    </div>
  );
}

export function BentoTickBar({
  percent,
  ticks = 34,
}: {
  percent: number | null | undefined;
  ticks?: number;
}) {
  const ratio = percent == null ? 0 : Math.max(0, Math.min(100, percent)) / 100;
  return (
    <div className="sfb-ticks" aria-hidden="true">
      {Array.from({ length: ticks }, (_, i) => (
        <i
          key={i}
          className={percent != null && i / (ticks - 1) <= ratio && ratio > 0 ? "on" : ""}
          style={{ transitionDelay: `${i * 8}ms` }}
        />
      ))}
    </div>
  );
}

export function BentoCapsuleBars({
  items,
  max = 100,
  suffix = "%",
}: {
  items: { label: string; value: number; accent?: boolean }[];
  max?: number;
  suffix?: string;
}) {
  const safeMax = Math.max(1, max, ...items.map((i) => i.value));
  return (
    <div className="sfb-caps-chart">
      {items.map((item, idx) => {
        const pct = Math.max(8, Math.round((item.value / safeMax) * 100));
        return (
          <div className="sfb-cap-col" key={`${item.label}-${idx}`} title={`${item.label}: ${item.value}${suffix}`}>
            <span className="sfb-cap-val">
              {item.value}
              {suffix}
            </span>
            <div className="sfb-cap-track">
              <div
                className={`sfb-cap-fill ${item.accent ? "is-accent" : ""}`}
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className="sfb-cap-label">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function BentoWaveSpark({
  values,
  labels,
  suffix = "",
}: {
  values: number[];
  labels?: string[];
  suffix?: string;
}) {
  if (!values.length) return null;
  const pts = values.length === 1 ? [values[0], values[0]] : values;
  const W = 520;
  const H = 128;
  const padY = 18;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const coords: [number, number][] = pts.map((v, i) => [
    (i / (pts.length - 1)) * W,
    H - padY - ((v - min) / span) * (H - padY * 2),
  ]);

  let d = `M${coords[0][0]},${coords[0][1]}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] || coords[i];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] || p2;
    const k = 0.18;
    d += ` C${(p1[0] + (p2[0] - p0[0]) * k).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) * k).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) * k).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) * k).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }

  const area = `${d} L${W},${H} L0,${H} Z`;
  const last = coords[coords.length - 1];
  const lastVal = values[values.length - 1];
  const lastLabel = labels?.[labels.length - 1];

  return (
    <div className="mt-4 w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[120px] block overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="sfbWaveFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#a9b2ff" stopOpacity="0.55" />
            <stop offset="65%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#sfbWaveFill)" />
        <path d={d} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx={last[0]} cy={last[1]} r="4.5" fill="#E8FF1F" stroke="#05082a" strokeWidth="2" />
        <g transform={`translate(${Math.min(W - 44, Math.max(44, last[0]))}, ${Math.max(14, last[1] - 18)})`}>
          <rect x="-38" y="-11" width="76" height="22" rx="11" fill="rgba(0,0,0,0.85)" />
          <text x="0" y="3.5" textAnchor="middle" fontSize="11" fontWeight="600" fill="#fff">
            {lastVal}
            {suffix}
          </text>
        </g>
      </svg>
      {labels && labels.length > 0 && (
        <div className="mt-1 flex items-center justify-between text-[10.5px] text-white/55 font-medium">
          <span>{labels[0]}</span>
          {labels.length > 2 && <span>{labels[Math.floor(labels.length / 2)]}</span>}
          <span>{lastLabel}</span>
        </div>
      )}
    </div>
  );
}
