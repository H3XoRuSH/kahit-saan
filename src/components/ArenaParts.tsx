"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Skull } from "lucide-react";
import type { OptionCard } from "@/lib/types";
import { isEliminated, netStrikes } from "@/lib/game-logic";
import { emitFx } from "@/lib/webgl-fx";

interface CardProps {
  index: number;
  card: OptionCard;
  limit: number;
  meId: string;
  onStrike: () => void;
  onHeart: () => void;
  locked: boolean;
}

export function FoodCard({ index, card, limit, meId, onStrike, onHeart, locked }: CardProps) {
  const reducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const net = netStrikes(card);
  const banned = isEliminated(card, limit);
  const prevBannedRef = useRef(banned);
  const danger = !banned && net > 0;
  const myStrike = card.strikesFrom.includes(meId);
  const myHeart = card.heartsFrom.includes(meId);
  const bg = banned ? "bg-tin/70" : danger ? "bg-amber-50" : "bg-white";
  const left = limit - net;

  useEffect(() => {
    if (!prevBannedRef.current && banned && cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      emitFx({
        type: "ban",
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        width: rect.width,
        height: rect.height,
      });
    }
    prevBannedRef.current = banned;
  }, [banned]);

  return (
    <div
      ref={cardRef}
      className={`enamel-plate relative flex min-w-0 flex-col justify-between gap-3 p-3 md:p-4 ${bg} transition-colors ${
        banned ? "opacity-80" : ""
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-1.5">
          <motion.h2
            key={card.strikesFrom.length}
            initial={reducedMotion ? false : { x: card.strikesFrom.length ? -4 : 0 }}
            animate={{ x: 0 }}
            transition={{ type: "spring", stiffness: 700, damping: 14 }}
            className={`min-w-0 break-words font-bold text-base md:text-lg leading-snug text-espresso ${
              banned ? "line-through opacity-75" : ""
            }`}
          >
            {card.title}
          </motion.h2>
          <span
            aria-hidden="true"
            className="hidden md:inline-block shrink-0 rounded border border-plate-border bg-milk px-1.5 py-0.5 font-mono text-xs font-bold text-espresso/75"
          >
            0{index + 1}
          </span>
        </div>

        {/* Tokens Container */}
        <div className="mt-2 flex min-h-7 flex-wrap items-center gap-1">
          {card.heartsFrom.map((p) => (
            <span
              key={p}
              className={`rounded-md border px-1.5 py-0.5 text-xs font-bold ${
                p === meId ? "border-calamansi bg-calamansi/15 text-calamansi" : "border-plate-border bg-white"
              }`}
            >
              {/* unslop-anything-ignore emoji-icon */}
              ❤️
            </span>
          ))}
          {card.strikesFrom.map((p) => (
            <span
              key={p}
              className={`rounded-md border px-1.5 py-0.5 text-xs font-bold ${
                p === meId ? "border-crimson bg-crimson/15 text-crimson" : "border-plate-border bg-white"
              }`}
            >
              {/* unslop-anything-ignore emoji-icon */}
              ❌
            </span>
          ))}
          {!card.heartsFrom.length && !card.strikesFrom.length && (
            <span className="font-mono text-xs font-bold text-espresso/70">READY</span>
          )}
        </div>
      </div>

      <div>
        {/* Status tag */}
        <div className="mb-2.5 font-mono text-xs font-bold uppercase tracking-wider">
          {banned ? (
            <span className="inline-flex items-center gap-1 rounded bg-crimson/15 px-2 py-0.5 text-crimson">
              <Skull size={12} strokeWidth={2.5} aria-hidden="true" /> EKIS NA
            </span>
          ) : danger ? (
            <span className="inline-flex items-center gap-1 rounded bg-mango/40 px-2 py-0.5 text-espresso">
              <AlertTriangle size={12} strokeWidth={2.5} aria-hidden="true" /> {left} AWAY
            </span>
          ) : (
            <span className="rounded bg-calamansi/15 px-2 py-0.5 text-calamansi">SAFE</span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-label={`Ekis ${card.title}`}
            aria-pressed={myStrike}
            disabled={locked}
            onClick={(e) => {
              if (!myStrike) {
                const rect = e.currentTarget.getBoundingClientRect();
                emitFx({
                  type: "strike",
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                });
              }
              onStrike();
            }}
            className={`enamel-press min-h-10 min-w-[4.5rem] flex-1 rounded-xl px-2 py-1.5 font-mono text-xs font-bold uppercase transition-colors ${
              myStrike
                ? "border border-crimson bg-crimson text-white shadow-xs"
                : "border border-plate-border bg-white text-espresso hover:border-crimson/50"
            } disabled:bg-tin disabled:text-espresso/55`}
          >
            {/* unslop-anything-ignore emoji-icon */}
            ❌ Ekis
          </button>
          <button
            type="button"
            aria-label={`Bet ${card.title}`}
            aria-pressed={myHeart}
            disabled={locked}
            onClick={(e) => {
              if (!myHeart) {
                const rect = e.currentTarget.getBoundingClientRect();
                emitFx({
                  type: "bet",
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                });
              }
              onHeart();
            }}
            className={`enamel-press min-h-10 min-w-[4.5rem] flex-1 rounded-xl px-2 py-1.5 font-mono text-xs font-bold uppercase transition-colors ${
              myHeart
                ? "border border-calamansi bg-calamansi text-white shadow-xs"
                : "border border-plate-border bg-white text-espresso hover:border-calamansi/50"
            } disabled:bg-tin disabled:text-espresso/55`}
          >
            {/* unslop-anything-ignore emoji-icon */}
            ❤️ Bet
          </button>
        </div>
      </div>

      {/* Painted Signboard Route Strike on Elimination */}
      <AnimatePresence>
        {banned && (
          <motion.div
            initial={reducedMotion ? false : { scale: 2, opacity: 0, rotate: -20 }}
            animate={{ scale: 1, opacity: 1, rotate: -10 }}
            transition={{ type: "spring", stiffness: 450, damping: 16 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <span className="rounded-xl border-2 border-crimson bg-white/95 px-3 py-1 font-mono text-xl font-black tracking-widest text-crimson shadow-md">
              [ EKIS! ]
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface DockProps {
  options: OptionCard[];
  meId: string;
  locked: boolean;
  onPickUp: (kind: "strike" | "heart", optionId: string) => void;
  onLock: () => void;
}

export function TokenDock({ options, meId, locked, onPickUp, onLock }: DockProps) {
  const strikes = options.filter((o) => o.strikesFrom.includes(meId));
  const heart = options.find((o) => o.heartsFrom.includes(meId));

  const slot = (key: string, label: string, emoji: string, card: OptionCard | undefined, kind: "strike" | "heart") => (
    <button
      key={key}
      type="button"
      aria-label={card ? `Pick up ${label} from ${card.title}` : `Empty ${label} slot`}
      disabled={!card || locked}
      onClick={() => card && onPickUp(kind, card.id)}
      className={`enamel-press flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center rounded-xl p-1.5 transition-colors ${
        card
          ? kind === "strike"
            ? "border border-crimson/40 bg-crimson/10 text-crimson"
            : "border border-calamansi/40 bg-calamansi/10 text-calamansi"
          : "border border-dashed border-plate-border bg-white text-espresso/75"
      }`}
    >
      <span aria-hidden="true" className={`text-base leading-none ${card ? "" : "opacity-60"}`}>
        {emoji}
      </span>
      <span className="w-full truncate text-center font-mono text-[11px] font-bold uppercase">
        {card ? card.title : "EMPTY"}
      </span>
    </button>
  );

  return (
    <div className="flex flex-wrap items-stretch gap-2 md:flex-col">
      <div className="grid min-w-[min(13rem,100%)] flex-1 grid-cols-[repeat(auto-fit,minmax(min(4.25rem,100%),1fr))] gap-1.5 md:grid-cols-3">
        {/* unslop-anything-ignore emoji-icon */}
        {slot("s0", "Ekis 1", "❌", strikes[0], "strike")}
        {/* unslop-anything-ignore emoji-icon */}
        {slot("s1", "Ekis 2", "❌", strikes[1], "strike")}
        {/* unslop-anything-ignore emoji-icon */}
        {slot("h", "Bet", "❤️", heart, "heart")}
      </div>
      <button
        type="button"
        onClick={onLock}
        className={`enamel-press min-h-12 rounded-xl px-4 py-2.5 md:py-3 font-mono text-xs font-bold uppercase leading-tight shadow-xs transition-colors ${
          locked
            ? "border border-calamansi bg-calamansi text-white"
            : "border border-espresso bg-espresso text-milk"
        }`}
      >
        {locked ? (
          <>
            LOCKED ✔
            <br className="md:hidden" />
            <span className="text-[11px] font-medium opacity-95 md:ml-2">TAP UNLOCK</span>
          </>
        ) : (
          "LOCK IN"
        )}
      </button>
    </div>
  );
}
