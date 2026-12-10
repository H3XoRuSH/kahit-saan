"use client";

import { useEffect, useState } from "react";
import type { Dispatch } from "react";
import { Timer, Users, WifiOff } from "lucide-react";
import type { ConnectionStatus, Intent, RoomState } from "@/lib/types";
import type { Action } from "@/lib/store";
import { nowMs } from "@/lib/clock";
import { FoodCard, TokenDock } from "./ArenaParts";

interface Props {
  room: RoomState;
  meId: string;
  isGuest: boolean;
  connectionStatus?: ConnectionStatus;
  dispatch: Dispatch<Action>;
  act: (i: Intent) => void;
}

export default function Arena({ room, meId, isGuest, connectionStatus, dispatch, act }: Props) {
  const [now, setNow] = useState(() => nowMs());

  useEffect(() => {
    const t = setInterval(() => {
      const n = nowMs();
      setNow(n);
      if (!isGuest) dispatch({ type: "TICK", now: n });
    }, 100);
    return () => clearInterval(t);
  }, [dispatch, isGuest]);

  const total = room.durationSeconds * 1000;
  const remaining = Math.max(0, (room.endsAtTimestamp ?? now) - now);
  const pct = Math.min(100, (remaining / total) * 100);
  const me = room.players[meId];
  const players = Object.values(room.players);
  const lockedCount = players.filter((p) => p.isLockedIn).length;
  const urgent = remaining < 10000;
  const locked = !me || me.isLockedIn;

  const place = (kind: "strike" | "heart", optionId: string) => act({ t: "place", kind, optionId });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      const onInteractive =
        target instanceof HTMLElement &&
        !!target.closest("button, a, select, summary, [role='button']");
      if (e.key.toLowerCase() === "l" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        act({ t: "lock" });
        return;
      }
      if (e.code === "Space" && !onInteractive) {
        e.preventDefault();
        act({ t: "lock" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [act]);

  const gridCols =
    room.options.length > 6
      ? "grid-cols-[repeat(auto-fit,minmax(min(9.5rem,100%),1fr))] md:grid-cols-3 lg:grid-cols-4"
      : "grid-cols-[repeat(auto-fit,minmax(min(9.5rem,100%),1fr))] md:grid-cols-3";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col md:grid md:h-dvh md:max-w-5xl md:grid-cols-12 md:gap-6 md:overflow-hidden md:px-6 md:py-6 lg:max-w-6xl lg:px-8">
      {/* Left Control Tower on PC/Tablet / Sticky Top HUD on Mobile */}
      <div className="contents md:col-span-4 md:flex md:min-h-0 md:flex-col md:justify-between md:gap-4 lg:col-span-3">
        <div className="sticky top-0 z-20 border-b border-plate-border bg-milk/95 px-3.5 pb-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-xs md:static md:rounded-2xl md:border md:bg-white md:p-4 md:shadow-sm">
          {(connectionStatus === "offline" || connectionStatus === "error") && (
            <div
              role="status"
              aria-live="polite"
              className="mb-2 flex items-center gap-1.5 rounded-lg border border-crimson/35 bg-crimson/10 px-2.5 py-1.5 font-mono text-xs font-bold text-crimson"
            >
              <WifiOff size={13} aria-hidden="true" />
              <span>{connectionStatus === "offline" ? "Offline" : "Reconnecting…"}</span>
            </div>
          )}

          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold uppercase text-espresso md:flex-col md:items-start md:gap-2">
            <h1 className="min-w-0 break-words">
              {room.roomCode} · {room.category}
            </h1>
            <span
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-0.5 font-bold tabular-nums transition-colors md:w-full md:py-1.5 md:text-2xl ${
                urgent ? "bg-crimson text-white" : "bg-mango/45 text-espresso"
              }`}
            >
              <Timer size={14} strokeWidth={2.5} className="md:h-5 md:w-5" aria-hidden="true" />
              <span>{(remaining / 1000).toFixed(1)}s</span>
            </span>
          </div>

          {/* Speedometer Countdown Bar */}
          <div className="h-3.5 overflow-hidden rounded-full border border-plate-border bg-white p-[1.5px] md:bg-milk">
            <div
              className={`h-full w-full origin-left rounded-full transition-transform duration-100 motion-reduce:transition-none ${
                urgent ? "bg-crimson" : "bg-teal"
              }`}
              style={{ transform: `scaleX(${pct / 100})` }}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 font-mono text-xs font-bold text-espresso/85 md:mt-2.5">
            <span className="inline-flex items-center gap-1">
              <Users size={13} strokeWidth={2.4} aria-hidden="true" />
              {/* unslop-anything-ignore emoji-icon */}
              <span>{players.length} · {room.strikeLimitToBan}❌ = EKIS</span>
            </span>
            <span className="rounded border border-plate-border bg-white px-1.5 py-0.5 shadow-2xs md:bg-milk">
              LOCKED {lockedCount}/{players.length}
            </span>
          </div>
          <div className="mt-1 font-mono text-[11px] font-medium text-espresso/75">
            {/* unslop-anything-ignore emoji-icon */}
            1❤️ BET cancels 2❌ EKIS
          </div>
        </div>

        {/* Live Passenger Status Roster (PC/Tablet Only) */}
        <div className="hidden md:flex md:min-h-0 md:flex-1 md:flex-col md:rounded-2xl md:border md:border-plate-border md:bg-white md:p-3.5">
          <div className="mb-2 flex items-center justify-between border-b border-plate-border/60 pb-1.5 font-mono text-xs font-bold uppercase tracking-wider text-espresso/80">
            <span>PASSENGERS</span>
            <span>{lockedCount}/{players.length} READY</span>
          </div>
          <ul className="flex flex-1 flex-col divide-y divide-plate-border/70 overflow-y-auto pr-1">
            {players.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between py-2 font-mono text-xs"
              >
                <span className="truncate font-bold text-espresso">
                  <span aria-hidden="true">{p.avatarEmoji} </span>
                  {p.name}
                </span>
                <span
                  className={`ml-2 shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold uppercase ${
                    p.isLockedIn
                      ? "bg-calamansi/15 text-calamansi"
                      : "bg-mango/35 text-espresso"
                  }`}
                >
                  {p.isLockedIn ? "LOCKED ✔" : "VOTING…"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Sticky Bottom on Mobile / Docked Bottom-Left on PC & Tablet */}
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-[430px] flex-col gap-2 border-t border-plate-border bg-milk/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg md:static md:mx-0 md:max-w-none md:rounded-2xl md:border md:bg-white md:p-3.5 md:shadow-sm">
          <div className="hidden md:flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider text-espresso/80">
            <span>YOUR TOKENS</span>
            <span>[L] TO LOCK</span>
          </div>
          <TokenDock
            options={room.options}
            meId={meId}
            locked={locked}
            onPickUp={place}
            onLock={() => act({ t: "lock" })}
          />
        </div>
      </div>

      {/* Right Stage: Grid of Route Signboard Cards */}
      <div
        className={`grid flex-1 auto-rows-min ${gridCols} content-start gap-3 p-3.5 pb-40 md:col-span-8 md:min-h-0 md:auto-rows-min md:gap-4 md:overflow-y-auto md:p-0 lg:col-span-9`}
      >
        {room.options.map((o, i) => (
          <FoodCard
            key={o.id}
            index={i}
            card={o}
            limit={room.strikeLimitToBan}
            meId={meId}
            locked={locked}
            onStrike={() => place("strike", o.id)}
            onHeart={() => place("heart", o.id)}
          />
        ))}
      </div>
    </main>
  );
}
