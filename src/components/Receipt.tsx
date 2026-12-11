"use client";

import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion, useReducedMotion } from "framer-motion";
import { Copy, Home, Hourglass, RotateCcw } from "lucide-react";
import type { OptionCard, RoomState } from "@/lib/types";
import { computeAwards, graveyard, isEliminated, rankOptions } from "@/lib/game-logic";
import type { Awards } from "@/lib/game-logic";
import { buildReceiptText } from "@/lib/receipt";
import { getThemeCopy } from "@/lib/presets";
import { emitFx } from "@/lib/webgl-fx";

interface Props {
  room: RoomState;
  onRematch: () => void;
  onHome: () => void;
  isGuest: boolean;
}

function LeaderRow({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-2 font-mono text-xs">
      <span className="truncate shrink font-bold text-espresso">{label}</span>
      <span className="min-w-4 flex-1 border-b border-dotted border-espresso/35" />
      <span className="shrink-0 font-bold text-espresso">{value}</span>
    </div>
  );
}

function ResiboSheet({
  room,
  winner,
  runners,
  dead,
  awards,
  name,
  signoff,
  timestampText,
  className,
}: {
  room: RoomState;
  winner: OptionCard;
  runners: OptionCard[];
  dead: OptionCard[];
  awards: Awards;
  name: (id: string) => string;
  signoff: string;
  timestampText: string;
  className: string;
}) {
  return (
    <section
      aria-label="Official Kahit Saan receipt"
      className={`receipt-wrap flex flex-col font-mono text-xs text-espresso ${className}`}
    >
      <div className="sari-paper receipt-edge flex min-h-0 flex-1 flex-col overflow-y-auto px-4.5 pt-5 pb-5 md:px-6 md:pt-6 md:pb-6">
        <div className="text-center md:flex md:items-end md:justify-between md:border-b md:border-dashed md:border-plate-border md:pb-3 md:text-left">
          <div>
            <h2 className="font-bold text-base tracking-widest">★ KAHIT SAAN RESIBO ★</h2>
            <div className="text-espresso/80">
              ROOM: {room.roomCode} · {room.category}
            </div>
          </div>
          <div className="mt-1 text-xs text-espresso/75 md:mt-0 md:text-right">{timestampText}</div>
        </div>

        <div className="my-3 border-t border-dashed border-plate-border md:hidden" />

        <div className="flex flex-col gap-3 md:my-4 md:grid md:grid-cols-2 md:gap-6">
          {/* Left Column: Rankings & Graveyard */}
          <div className="flex flex-col gap-3 md:gap-4 md:border-r md:border-dashed md:border-plate-border md:pr-5">
            <div>
              <h3 className="mb-2 font-bold uppercase tracking-wider text-espresso">
                OFFICIAL SURVIVOR RANKING
              </h3>
              <div className="flex flex-col gap-1.5">
                <LeaderRow
                  label={<span className="[font-synthesis:weight]">{`1. ${winner.title}`}</span>}
                  // unslop-anything-ignore emoji-icon
                  value={`❤️${winner.heartsFrom.length} ❌${winner.strikesFrom.length}`}
                />
                {runners.map((o, i) => (
                  <LeaderRow
                    key={o.id}
                    label={`${i + 2}. ${o.title}`}
                    // unslop-anything-ignore emoji-icon
                    value={`❤️${o.heartsFrom.length} ❌${o.strikesFrom.length}`}
                  />
                ))}
              </div>
            </div>

            <div className="border-t border-dashed border-plate-border pt-3">
              <h3 className="mb-2 font-bold uppercase tracking-wider text-espresso">
                EKIS GRAVEYARD (ELIMINATED)
              </h3>
              {dead.length ? (
                <div className="flex flex-col gap-1.5">
                  {dead.map((o) => (
                    <LeaderRow
                      key={o.id}
                      label={<s>{o.title}</s>}
                      // unslop-anything-ignore emoji-icon
                      value={`❌${o.strikesFrom.length} ❤️${o.heartsFrom.length}`}
                    />
                  ))}
                </div>
              ) : (
                <div className="font-mono text-xs text-espresso/75 italic">
                  Zero casualties. Suspiciously agreeable barkada.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Barkada Awards */}
          <div className="border-t border-dashed border-plate-border pt-3 md:border-t-0 md:pt-0">
            <h3 className="mb-2 font-bold uppercase tracking-wider text-espresso">BARKADA AWARDS</h3>
            <div className="flex flex-col gap-2 text-xs">
              {awards.butchers.map((b, i) => (
                <div key={i} className="leading-snug">
                  <b>Master Butcher:</b> <span>{name(b.playerId)}</span>{" "}
                  <span className="text-espresso/75">(killed {b.optionTitle})</span>
                </div>
              ))}
              {awards.lifesavers.map((p) => (
                <div key={p} className="leading-snug">
                  <b>Lifesaver:</b> <span>{name(p)}</span>{" "}
                  <span className="text-espresso/75">(saved winner)</span>
                </div>
              ))}
              {awards.kahitSaan.map((p) => (
                <div key={p} className="leading-snug">
                  <b>Certified &quot;Kahit Saan&quot;:</b> <span>{name(p)}</span>{" "}
                  <span className="text-espresso/75">(unused tokens)</span>
                </div>
              ))}
              {!awards.butchers.length && !awards.lifesavers.length && !awards.kahitSaan.length && (
                <div className="font-mono text-xs text-espresso/75 italic">
                  No awards. Standard purge behavior.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-3 border-t border-dashed border-plate-border pt-3 text-center font-mono md:mt-auto">
          <svg
            aria-hidden="true"
            viewBox="0 0 180 22"
            className="mx-auto mb-1.5 h-5 w-44 text-espresso/70"
            fill="currentColor"
          >
            <rect x="2" y="0" width="3" height="22" />
            <rect x="8" y="0" width="1.5" height="22" />
            <rect x="13" y="0" width="4" height="22" />
            <rect x="21" y="0" width="2" height="22" />
            <rect x="26" y="0" width="1.5" height="22" />
            <rect x="31" y="0" width="5" height="22" />
            <rect x="40" y="0" width="2" height="22" />
            <rect x="45" y="0" width="3" height="22" />
            <rect x="52" y="0" width="1.5" height="22" />
            <rect x="57" y="0" width="4" height="22" />
            <rect x="64" y="0" width="2" height="22" />
            <rect x="70" y="0" width="3.5" height="22" />
            <rect x="77" y="0" width="1.5" height="22" />
            <rect x="82" y="0" width="5" height="22" />
            <rect x="91" y="0" width="2" height="22" />
            <rect x="96" y="0" width="1.5" height="22" />
            <rect x="101" y="0" width="4" height="22" />
            <rect x="109" y="0" width="2" height="22" />
            <rect x="114" y="0" width="3" height="22" />
            <rect x="121" y="0" width="1.5" height="22" />
            <rect x="126" y="0" width="5" height="22" />
            <rect x="135" y="0" width="2" height="22" />
            <rect x="141" y="0" width="3" height="22" />
            <rect x="148" y="0" width="1.5" height="22" />
            <rect x="153" y="0" width="4" height="22" />
            <rect x="161" y="0" width="2" height="22" />
            <rect x="167" y="0" width="3" height="22" />
            <rect x="174" y="0" width="4" height="22" />
          </svg>
          <div className="mt-1 font-bold text-xs uppercase">{signoff}</div>
          <div className="text-xs text-espresso/75 uppercase">WALANG SISIHAN · SALAMAT SA BYAHE</div>
        </div>
      </div>
      <div aria-hidden="true" className="receipt-teeth shrink-0" />
    </section>
  );
}

export default function Receipt({ room, onRematch, onHome, isGuest }: Props) {
  const [copied, setCopied] = useState(false);
  const [fallbackTime] = useState(() => Date.now());
  const reducedMotion = useReducedMotion();
  const limit = room.strikeLimitToBan;
  const winner = room.options.find((o) => o.id === room.winnerId)!;
  const ranked = rankOptions(room.options, limit);
  const runners = ranked.filter((o) => o.id !== winner.id && !isEliminated(o, limit));
  const dead = graveyard(room.options, limit);
  const awards = computeAwards(room.options, room.players, room.feed, limit, room.winnerId);
  const name = (id: string) => `${room.players[id]?.avatarEmoji ?? ""} ${room.players[id]?.name ?? "???"}`;
  const theme = getThemeCopy(room.themeId);
  const timestampText = new Date(room.finishedAt ?? fallbackTime).toLocaleString();

  useEffect(() => {
    if (reducedMotion) return;
    if (emitFx({ type: "fiesta", origin: "sides" })) return;
    const colors = ["#FFB300", "#00695C", "#B71C1C", "#2E7D32"];
    confetti({
      particleCount: 24,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.75 },
      colors,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 24,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.75 },
      colors,
      disableForReducedMotion: true,
    });
  }, [reducedMotion]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildReceiptText(room));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this:", buildReceiptText(room));
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-4 px-4 pb-8 pt-5 md:grid md:h-dvh md:max-w-5xl md:grid-cols-12 md:items-center md:gap-6 md:overflow-hidden md:px-6 md:py-6 lg:max-w-6xl lg:px-8">
      {/* Left Wing on PC/Tablet: Winner Champion Plate + Desktop Action Dock */}
      <div className="contents md:col-span-5 md:flex md:flex-col md:justify-center md:gap-4">
        {/* Winner Champion Plate */}
        <motion.div
          initial={reducedMotion ? false : { y: 6, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 350, damping: 18 }}
          className="enamel-plate border-mango-dark/40 !bg-mango p-5 md:p-6 text-center text-espresso shadow-sm"
        >
          <div className="font-mono text-xs font-bold uppercase tracking-widest text-espresso">
            {theme.winnerPrefix}
          </div>
          <h1 className="sign-dropshadow my-1.5 md:my-2.5 font-extrabold text-3xl sm:text-4xl leading-tight tracking-tight text-espresso [font-synthesis:weight]">
            {winner.title}
          </h1>
          <div className="font-mono text-xs font-bold text-espresso">
            {/* unslop-anything-ignore emoji-icon */}
            SURVIVED WITH ❤️ x{winner.heartsFrom.length}
          </div>
        </motion.div>

        {/* Mobile Receipt placement (between champion plate and action dock) */}
        <ResiboSheet
          room={room}
          winner={winner}
          runners={runners}
          dead={dead}
          awards={awards}
          name={name}
          signoff={theme.receiptSignoff}
          timestampText={timestampText}
          className="md:hidden"
        />

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={copy}
            className="enamel-press flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-mango-dark/40 bg-mango py-3.5 font-mono text-sm font-bold uppercase text-espresso shadow-xs hover:bg-amber-400"
          >
            <Copy size={16} strokeWidth={2.5} aria-hidden="true" />{" "}
            {copied ? "RESIBO COPIED! ✔" : "COPY RESIBO FOR GC"}
          </button>

          {isGuest ? (
            <div className="enamel-plate flex items-center justify-center gap-2 py-3 text-center font-mono text-xs font-bold text-espresso/85">
              <Hourglass size={15} strokeWidth={2.4} aria-hidden="true" />
              <span>Waiting for driver to run it back…</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onRematch}
              className="enamel-press flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-teal-dark bg-teal py-3.5 font-mono text-sm font-bold uppercase text-white shadow-md hover:bg-teal-dark"
            >
              <RotateCcw size={16} strokeWidth={2.5} aria-hidden="true" /> BYAHE ULIT (REMATCH)
            </button>
          )}

          <button
            type="button"
            onClick={onHome}
            className="enamel-press flex min-h-11 items-center justify-center gap-2 rounded-xl border border-plate-border bg-white py-2.5 font-mono text-xs font-bold uppercase text-espresso hover:border-espresso/30"
          >
            <Home size={15} strokeWidth={2.5} aria-hidden="true" />{" "}
            {isGuest ? "LEAVE JEEP" : "NEW DECISION LIST"}
          </button>
        </div>
      </div>

      {/* Widescreen Resibo Paper Chit (PC/Tablet Right Stage) */}
      <ResiboSheet
        room={room}
        winner={winner}
        runners={runners}
        dead={dead}
        awards={awards}
        name={name}
        signoff={theme.receiptSignoff}
        timestampText={timestampText}
        className="hidden md:col-span-7 md:flex md:max-h-[88dvh]"
      />
    </main>
  );
}
