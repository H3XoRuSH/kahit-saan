"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch } from "react";
import { motion, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import { Disc3 } from "lucide-react";
import type { RoomState, WheelState } from "@/lib/types";
import type { Action } from "@/lib/store";
import { emitFx } from "@/lib/webgl-fx";
import SpinWheelCanvas, { WHEEL_SLICE_COLORS } from "@/components/SpinWheelCanvas";

interface Props {
  room: RoomState;
  wheel: WheelState;
  isGuest: boolean;
  dispatch: Dispatch<Action>;
}

const SLICE_COLORS = WHEEL_SLICE_COLORS;

export default function SpinWheel({ room, wheel, isGuest, dispatch }: Props) {
  const candidates = useMemo(
    () => room.options.filter((o) => wheel.candidateIds.includes(o.id)),
    [room.options, wheel.candidateIds],
  );
  const numSlices = Math.max(1, candidates.length);
  const sliceAngle = 360 / numSlices;
  const reducedMotion = useReducedMotion();
  const [useFallbackSvg, setUseFallbackSvg] = useState(false);
  const ended = useRef(false);

  useEffect(() => {
    const revealTimer = setTimeout(() => {
      if (!reducedMotion && !emitFx({ type: "fiesta", origin: "center" })) {
        confetti({
          particleCount: 35,
          spread: 55,
          origin: { y: 0.6 },
          disableForReducedMotion: true,
        });
      }
    }, wheel.durationMs);

    const finishTimer = setTimeout(() => {
      if (!isGuest && !ended.current) {
        ended.current = true;
        dispatch({ type: "WHEEL_END" });
      }
    }, wheel.durationMs + 2000);

    return () => {
      clearTimeout(revealTimer);
      clearTimeout(finishTimer);
    };
  }, [wheel.durationMs, isGuest, dispatch, reducedMotion]);

  const radius = 140;
  const center = 150;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-5 overflow-x-hidden bg-milk p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] md:grid md:h-dvh md:max-w-5xl md:grid-cols-12 md:gap-8 md:overflow-hidden md:px-6 md:py-6 lg:max-w-6xl lg:px-8">
      {/* Left Column on PC/Tablet: Header Banner & Contender Legend */}
      <div className="flex w-full flex-col gap-4 md:col-span-5">
        <div className="enamel-plate w-full border-mango-dark/40 !bg-mango p-4 md:p-5 text-center md:text-left text-espresso shadow-md">
          <div className="jeepney-stripes mb-2 h-2 w-full rounded-full" />
          <div className="inline-flex items-center justify-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-crimson-dark md:justify-start">
            <Disc3 size={14} strokeWidth={2.5} aria-hidden="true" />
            <span>PATAS SA TAP WAR!</span>
          </div>
          <h1 className="sign-dropshadow font-extrabold text-2xl md:text-3xl leading-tight">
            GULONG NG PALAD!
          </h1>
          <div className="mt-1 font-mono text-xs font-bold uppercase text-espresso/85">
            Tadhana na ang bahala sa {candidates.length} pantay na boto!
          </div>
        </div>

        {/* Tied Contenders Legend (PC/Tablet) */}
        <div className="hidden md:flex md:flex-col md:gap-2 enamel-plate p-4">
          <div className="border-b border-plate-border/60 pb-1.5 font-mono text-xs font-bold uppercase tracking-wider text-espresso/80">
            TIED CONTENDERS ({candidates.length})
          </div>
          <ul className="flex flex-col gap-1.5">
            {candidates.map((c, i) => (
              <li key={c.id} className="flex items-center gap-2.5 font-mono text-xs font-bold text-espresso">
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 rounded-sm border border-espresso/40"
                  style={{ backgroundColor: SLICE_COLORS[i % SLICE_COLORS.length] }}
                />
                <span className="truncate">{c.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Wheel Area */}
      <div className="relative my-auto flex w-full flex-col items-center justify-center gap-4 py-4 md:col-span-7">
        {!reducedMotion && !useFallbackSvg ? (
          <SpinWheelCanvas
            candidates={candidates}
            targetRotation={wheel.targetRotation}
            durationMs={wheel.durationMs}
            onUnsupported={() => setUseFallbackSvg(true)}
          />
        ) : (
        /* Fallback SVG Wheel (reduced-motion or WebGL unavailable) */
        <div className="relative flex items-center justify-center pt-4">
          <div aria-hidden="true" className="absolute top-0 z-20 flex flex-col items-center">
            <div className="h-0 w-0 border-x-[14px] border-x-transparent border-t-[24px] border-t-crimson drop-shadow-md" />
            {/* unslop-anything-ignore status-dot */}
            <div className="-mt-1 h-2.5 w-2.5 rounded-full bg-white border-2 border-crimson" />
          </div>

          {/* Outer Wheel Rim */}
          <div className="relative rounded-full border-4 border-plate-border bg-espresso p-2 shadow-2xl">
            {/* Animated Wheel */}
            <motion.div
              initial={{ rotate: 0 }}
              animate={{ rotate: reducedMotion ? wheel.targetRotation % 360 : wheel.targetRotation }}
              transition={{
                duration: reducedMotion ? 0.35 : wheel.durationMs / 1000,
                ease: [0.12, 0.8, 0.25, 1],
              }}
              className="h-[268px] w-[268px] max-h-[74vw] max-w-[74vw] overflow-hidden rounded-full shadow-inner md:h-[400px] md:w-[400px] md:max-h-[68dvh] md:max-w-[68dvh]"
            >
              <svg
                viewBox="0 0 300 300"
                role="img"
                aria-label={`Spinning wheel with ${candidates.map((c) => c.title).join(", ")}`}
                className="h-full w-full"
              >
                {candidates.map((candidate, i) => {
                  const startAngle = i * sliceAngle;
                  const endAngle = (i + 1) * sliceAngle;
                  const midAngle = startAngle + sliceAngle / 2;
                  const color = SLICE_COLORS[i % SLICE_COLORS.length];

                  // Coordinates with 0deg at 12 o'clock
                  const radStart = (startAngle * Math.PI) / 180;
                  const radEnd = (endAngle * Math.PI) / 180;
                  const x1 = center + radius * Math.sin(radStart);
                  const y1 = center - radius * Math.cos(radStart);
                  const x2 = center + radius * Math.sin(radEnd);
                  const y2 = center - radius * Math.cos(radEnd);
                  const largeArc = sliceAngle > 180 ? 1 : 0;

                  const pathData = `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

                  return (
                    <g key={candidate.id}>
                      <path d={pathData} fill={color} stroke="#1A1817" strokeWidth="2" />
                      {(() => {
                        const raw = candidate.title.trim();
                        const isDuo = numSlices === 2;
                        const maxChars = isDuo ? 15 : numSlices <= 4 ? 13 : 11;
                        const title = raw.length > maxChars ? `${raw.slice(0, maxChars - 1)}…` : raw;
                        const fontSize = isDuo
                          ? "20px"
                          : numSlices <= 3
                          ? title.length > 9
                            ? "13px"
                            : "15px"
                          : numSlices <= 5
                          ? title.length > 8
                            ? "11px"
                            : "12px"
                          : title.length > 8
                          ? "10px"
                          : "11px";
                        const labelRotate = midAngle < 180 ? -90 : 90;

                        return isDuo ? (
                          <g
                            transform={`rotate(${midAngle} ${center} ${center}) translate(${center}, ${
                              center - radius * 0.52
                            })`}
                          >
                            <text
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#FFFFFF"
                              className="select-none pointer-events-none uppercase font-black"
                              style={{
                                fontSize,
                                fontWeight: 900,
                                paintOrder: "stroke fill",
                                stroke: "#1A1817",
                                strokeWidth: "3px",
                              }}
                            >
                              {title}
                            </text>
                          </g>
                        ) : (
                          <g transform={`rotate(${midAngle} ${center} ${center})`}>
                            <text
                              x={center}
                              y={71}
                              transform={`rotate(${labelRotate}, ${center}, 71)`}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#FFFFFF"
                              className="select-none pointer-events-none uppercase font-black"
                              style={{
                                fontSize,
                                fontWeight: 900,
                                paintOrder: "stroke fill",
                                stroke: "#1A1817",
                                strokeWidth: "2.5px",
                                letterSpacing: "0.02em",
                              }}
                            >
                              {title}
                            </text>
                          </g>
                        );
                      })()}
                    </g>
                  );
                })}

                {/* Center Hub */}
                <circle cx={center} cy={center} r="26" fill="#1A1817" stroke="#FFF" strokeWidth="3" />
                <circle cx={center} cy={center} r="16" fill="#FFB300" />
              </svg>
            </motion.div>
          </div>
        </div>
        )}

        {/* Compact Contenders Legend on Mobile */}
        <ul className="flex flex-wrap justify-center gap-1.5 md:hidden">
          {candidates.map((c, i) => (
            <li
              key={c.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-plate-border bg-white px-2 py-1 font-mono text-xs font-bold text-espresso"
            >
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-sm border border-espresso/40"
                style={{ backgroundColor: SLICE_COLORS[i % SLICE_COLORS.length] }}
              />
              <span>{c.title}</span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
