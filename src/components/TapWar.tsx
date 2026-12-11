"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Megaphone } from "lucide-react";
import type { Intent, RoomState, TapWarState } from "@/lib/types";
import type { Action } from "@/lib/store";
import { TAP_WAR_MS } from "@/lib/store";
import { nowMs } from "@/lib/clock";
import { emitFx } from "@/lib/webgl-fx";

interface Props {
  room: RoomState;
  tap: TapWarState;
  isGuest: boolean;
  dispatch: Dispatch<Action>;
  act: (i: Intent) => void;
}

export default function TapWar({ room, tap, isGuest, dispatch, act }: Props) {
  const [now, setNow] = useState(() => nowMs());
  const [mine, setMine] = useState(0);
  const reducedMotion = useReducedMotion();
  const ended = useRef(false);
  const pending = useRef<Record<string, number>>({});
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const finalists = room.options.filter((o) => tap.finalists.includes(o.id));
  const totalTaps = finalists.reduce((s, o) => s + o.tiebreakerTaps, 0) || 1;

  useEffect(() => {
    const t = setInterval(() => {
      const n = nowMs();
      setNow(n);

      if (isGuest) {
        for (const [optionId, c] of Object.entries(pending.current)) {
          if (c > 0) act({ t: "tap", optionId, n: c });
        }
        pending.current = {};
        return;
      }
      if (n >= tap.endsAt) {
        if (!ended.current) {
          ended.current = true;
          dispatch({ type: "TAP_END", r: Math.random() });
        }
        return;
      }
    }, 100);
    return () => clearInterval(t);
  }, [tap.endsAt, dispatch, act, isGuest]);

  const rawLeft = Math.max(0, tap.endsAt - now);
  const left = Math.min(TAP_WAR_MS, rawLeft);
  const active = rawLeft <= TAP_WAR_MS;

  const onTap = useCallback(
    (optionId: string, tone: "crimson" | "teal", point?: { x: number; y: number }) => {
      if (!active) return;
      if (point) {
        emitFx({ type: "tap", x: point.x, y: point.y, tone });
      } else {
        const el = btnRefs.current[optionId];
        if (el) {
          const rect = el.getBoundingClientRect();
          emitFx({
            type: "tap",
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            tone,
          });
        }
      }
      setMine((m) => m + 1);
      if (isGuest) pending.current[optionId] = (pending.current[optionId] ?? 0) + 1;
      else act({ t: "tap", optionId, n: 1 });
    },
    [active, isGuest, act],
  );

  const keyStateRef = useRef({ finalists, onTap });
  useEffect(() => {
    keyStateRef.current = { finalists, onTap };
  }, [finalists, onTap]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const { finalists: cur, onTap: tapFn } = keyStateRef.current;
      let idx = -1;
      const num = Number(e.key);
      if (num >= 1 && num <= 8) idx = num - 1;
      else if (e.key === "ArrowLeft") idx = 0;
      else if (e.key === "ArrowRight") idx = 1;
      else if (e.key === "ArrowUp") idx = 2;
      else if (e.key === "ArrowDown") idx = 3;
      if (idx >= 0 && cur[idx]) {
        e.preventDefault();
        tapFn(cur[idx].id, idx % 2 !== 0 ? "teal" : "crimson");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const compactMobile = finalists.length >= 4;
  const gridCols =
    finalists.length === 2
      ? "grid-cols-1 md:grid-cols-2"
      : finalists.length === 3
      ? "grid-cols-1 md:grid-cols-3"
      : finalists.length === 4
      ? "grid-cols-2 md:grid-cols-2 lg:grid-cols-4"
      : "grid-cols-2 md:grid-cols-3";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-3 bg-milk p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] md:h-dvh md:max-w-5xl md:gap-5 md:overflow-hidden md:px-6 md:py-6 lg:max-w-6xl lg:px-8">
      {/* Horn Duel Header */}
      <div className="enamel-plate border-mango-dark/40 !bg-mango p-3.5 text-center text-espresso shadow-md md:px-6 md:py-4 md:text-left">
        <div className="jeepney-stripes mb-2.5 h-2 w-full rounded-full" />
        <div className="md:flex md:items-center md:justify-between md:gap-6">
          <div className="md:flex-1">
            <div className="inline-flex items-center justify-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-crimson-dark md:justify-start">
              <Megaphone size={14} strokeWidth={2.5} aria-hidden="true" />
              <span>PATAS ANG LABAN · BUBUSINA NA!</span>
            </div>
            <h1 className="sign-dropshadow font-extrabold text-2xl md:text-3xl leading-tight">
              5-SECOND TAP WAR!
            </h1>
          </div>

          <div className="mt-1 md:mt-0 md:flex md:w-72 md:shrink-0 md:flex-col md:items-end">
            <div className="my-1 font-mono text-4xl md:text-5xl font-extrabold tabular-nums">
              {(left / 1000).toFixed(1)}s
            </div>
            <div className="mx-auto h-3 w-4/5 overflow-hidden rounded-full border border-espresso/20 bg-white md:mx-0 md:w-full">
              <div
                className="h-full w-full origin-left rounded-full bg-crimson transition-transform duration-100 motion-reduce:transition-none"
                style={{ transform: `scaleX(${Math.min(1, left / TAP_WAR_MS)})` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Giant Enamel Mash Buttons (Compact 2-Col on Mobile for 4+, Side-by-Side Arcade Paddles on PC/Tablet) */}
      <div className={`grid flex-1 ${gridCols} gap-2.5 md:gap-5 md:min-h-0`}>
        {finalists.map((o, i) => {
          const isSecond = i % 2 !== 0;
          return (
            <motion.button
              key={o.id}
              ref={(el) => {
                btnRefs.current[o.id] = el;
              }}
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              onPointerDown={(e) =>
                onTap(o.id, isSecond ? "teal" : "crimson", { x: e.clientX, y: e.clientY })
              }
              onClick={(e) => {
                if (e.detail === 0) onTap(o.id, isSecond ? "teal" : "crimson");
              }}
              className={`enamel-press flex ${
                compactMobile ? "min-h-[112px] p-3" : "min-h-[140px] p-4"
              } min-w-0 select-none flex-col items-center justify-center gap-1.5 rounded-2xl border md:p-6 shadow-md transition-colors ${
                isSecond
                  ? "border-teal-dark bg-teal text-white hover:bg-teal-dark"
                  : "border-crimson bg-crimson text-white hover:bg-crimson-dark"
              }`}
              style={{ touchAction: "manipulation" }}
            >
              <span className="font-mono text-xs font-bold uppercase tracking-wider">
                TAP TO CROWN <span className="hidden md:inline">· [KEY {i + 1}]</span>
              </span>
              <span
                className={`sign-dropshadow max-w-full break-words text-center font-extrabold leading-tight tracking-tight ${
                  compactMobile ? "text-xl md:text-3xl" : "text-3xl md:text-4xl"
                }`}
              >
                {o.title}
              </span>
              <span
                className={`font-mono font-extrabold tabular-nums leading-none ${
                  compactMobile ? "text-4xl md:text-6xl" : "text-5xl md:text-7xl"
                }`}
              >
                {o.tiebreakerTaps}
              </span>

              {/* Progress split bar */}
              <div className="mt-1 h-2.5 w-4/5 overflow-hidden rounded-full border border-black/15 bg-white/40">
                <div
                  className="h-full w-full origin-left rounded-full bg-espresso transition-transform duration-100 motion-reduce:transition-none"
                  style={{ transform: `scaleX(${o.tiebreakerTaps / totalTaps})` }}
                />
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-wider">
                <span>BUSINA!</span>
                <Megaphone size={13} strokeWidth={2.5} aria-hidden="true" />
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="rounded-xl border border-plate-border bg-white p-2 md:py-2.5 text-center font-mono text-xs font-bold uppercase text-espresso shadow-xs">
        YOUR TAPS: {mine}{" "}
        <span className="hidden md:inline text-espresso/75">
          · CLICK OR PRESS NUMBER KEYS (1–{Math.min(8, finalists.length)})
        </span>
      </div>
    </main>
  );
}
