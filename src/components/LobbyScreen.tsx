"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Ban, Copy, Dices, Hourglass, Play, QrCode, RefreshCw, WifiOff, X } from "lucide-react";
import JeepneyQRCode from "@/components/JeepneyQRCode";
import { RANDOM_NICKNAMES } from "@/lib/nicknames";
import { useDefaultAlias } from "@/lib/identity";
import AliasTooltip from "@/components/AliasTooltip";
import { getSupabase } from "@/lib/supabase";
import type { ConnectionStatus, GameConfig, HumanInfo } from "@/lib/types";

function BrandPlate() {
  return (
    <div className="enamel-plate-sm inline-block self-start border-mango-dark/30 bg-mango px-3.5 py-1">
      <h1 className="sign-dropshadow font-extrabold text-2xl tracking-tight text-espresso">KAHIT SAAN</h1>
    </div>
  );
}

export function JoinGate({
  code,
  nickname,
  onNick,
  onJoin,
  onBack,
}: {
  code: string;
  nickname: string;
  onNick: (n: string) => void;
  onJoin: () => void;
  onBack: () => void;
}) {
  const [status, setStatus] = useState<"checking" | "found" | "not_found" | "connection_error">(() =>
    typeof navigator !== "undefined" && !navigator.onLine ? "connection_error" : "checking",
  );
  const [attempt, setAttempt] = useState(0);
  const defaultAlias = useDefaultAlias();

  useEffect(() => {
    let isMounted = true;
    let cleaned = false;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const offlineTimer = setTimeout(() => {
        if (isMounted) setStatus("connection_error");
      }, 0);
      return () => {
        isMounted = false;
        clearTimeout(offlineTimer);
      };
    }

    const sb = getSupabase();
    const ch = sb.channel(`room:${code}`, {
      config: { broadcast: { self: false, ack: false } },
    });

    const cleanupChannel = () => {
      if (cleaned) return;
      cleaned = true;
      sb.removeChannel(ch);
    };

    const markFound = () => {
      cleanupChannel();
      if (isMounted) setStatus("found");
    };

    ch.on("broadcast", { event: "state" }, ({ payload }) => {
      if (payload?.hostId) markFound();
    });

    ch.on("presence", { event: "sync" }, () => {
      const st = ch.presenceState<{ isHost?: boolean }>();
      const hasHost = Object.values(st).some((metas) => metas.some((m) => m.isHost));
      if (hasHost) markFound();
    });

    ch.subscribe(async (subStatus) => {
      if (subStatus === "SUBSCRIBED") {
        ch.send({ type: "broadcast", event: "hello", payload: {} });
      } else if (subStatus === "CHANNEL_ERROR" || subStatus === "TIMED_OUT" || subStatus === "CLOSED") {
        cleanupChannel();
        if (isMounted) setStatus((cur) => (cur === "checking" ? "connection_error" : cur));
      }
    });

    const timer = setTimeout(() => {
      if (isMounted) {
        const offline = typeof navigator !== "undefined" && !navigator.onLine;
        setStatus((cur) => (cur === "checking" ? (offline ? "connection_error" : "not_found") : cur));
      }
    }, 2500);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      cleanupChannel();
    };
  }, [code, attempt]);

  if (status === "checking") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-4 px-4 py-6 md:max-w-xl">
        <BrandPlate />
        <div role="status" aria-live="polite" className="sari-paper p-6 md:p-8 text-center">
          <div className="font-mono text-sm md:text-base font-bold tracking-wider text-teal">
            CHECKING TERMINAL [{code}]…
          </div>
          <div className="mt-2 text-xs text-espresso/75">Pinging active driver via Supabase</div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="enamel-press min-h-11 rounded-xl border border-plate-border bg-white py-2.5 font-mono text-xs font-bold uppercase text-espresso"
        >
          ← Back to main menu
        </button>
      </main>
    );
  }

  if (status === "connection_error") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-4 px-4 py-6 md:max-w-xl">
        <BrandPlate />
        <div role="alert" className="sari-paper flex flex-col items-center p-6 md:p-8 text-center">
          <WifiOff size={36} strokeWidth={2.2} className="mb-3 text-crimson" aria-hidden="true" />
          <div className="w-full rounded-lg border border-crimson/30 bg-crimson/10 py-1.5 font-mono text-sm font-bold uppercase text-crimson">
            CANNOT REACH TERMINAL
          </div>
          <p className="mt-3 text-xs leading-relaxed text-espresso/85">
            Could not connect to room <b>{code}</b>. Check your internet connection and retry.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setStatus("checking");
              setAttempt((a) => a + 1);
            }}
            className="enamel-press flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-dark bg-teal py-3 font-mono text-xs font-bold uppercase text-white"
          >
            <RefreshCw size={15} strokeWidth={2.5} aria-hidden="true" /> Retry Connection
          </button>
          <button
            type="button"
            onClick={onBack}
            className="enamel-press min-h-11 rounded-xl border border-plate-border bg-white py-2.5 font-mono text-xs font-bold uppercase text-espresso"
          >
            ← Back to main menu
          </button>
        </div>
      </main>
    );
  }

  if (status === "not_found") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-4 px-4 py-6 md:max-w-xl">
        <BrandPlate />
        <div role="alert" className="sari-paper flex flex-col items-center p-6 md:p-8 text-center">
          <Ban size={36} strokeWidth={2.2} className="mb-3 text-crimson" aria-hidden="true" />
          <div className="w-full rounded-lg border border-crimson/30 bg-crimson/10 py-1.5 font-mono text-sm font-bold uppercase text-crimson">
            ROOM NOT FOUND
          </div>
          <p className="mt-3 text-xs leading-relaxed text-espresso/85">
            Room <b>{code}</b> does not exist or the driver has already left.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="enamel-press min-h-12 rounded-xl border border-mango-dark/30 bg-mango py-3 font-mono text-xs font-bold uppercase text-espresso"
        >
          ← Back to main menu
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-4 px-4 py-6 md:max-w-2xl md:px-6">
      <BrandPlate />

      {/* Horizontal 2-Part Boarding Ticket on PC/Tablet */}
      <div className="sari-paper flex flex-col gap-4 p-5 md:grid md:grid-cols-12 md:gap-0 md:p-0">
        {/* Ticket Stub Left (md:col-span-5) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plate-border/60 pb-3 md:col-span-5 md:flex-col md:items-start md:justify-between md:rounded-l-[12.5px] md:border-b-0 md:border-r md:border-dashed md:border-espresso/25 md:bg-mango/25 md:p-6">
          <div>
            <div className="font-mono text-xs font-bold uppercase text-espresso/75">BOARDING PASS</div>
            <div className="font-mono text-xl md:text-3xl font-extrabold tracking-wider text-espresso md:mt-1">
              {code}
            </div>
          </div>
          <span className="rounded-md border border-calamansi/30 bg-calamansi/10 px-2 py-0.5 font-mono text-xs font-bold text-calamansi">
            ROUTE ACTIVE
          </span>
        </div>

        {/* Ticket Body Right (md:col-span-7) */}
        <div className="flex flex-col gap-4 md:col-span-7 md:justify-between md:p-6">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-espresso">
              <label htmlFor="guest-alias-input">YOUR BARKADA ALIAS</label>
              <AliasTooltip defaultAlias={defaultAlias} />
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                id="guest-alias-input"
                type="text"
                autoComplete="nickname"
                value={nickname}
                maxLength={20}
                placeholder={defaultAlias || "Your nickname"}
                title={`You will be introduced as ${defaultAlias} if no alias is entered`}
                onChange={(e) => onNick(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onJoin()}
                className="enamel-plate-sm min-w-[min(10rem,100%)] flex-1 bg-white px-3 py-2.5 text-base text-espresso placeholder:text-espresso/60 focus:border-teal md:text-sm"
              />
              <button
                type="button"
                onClick={() => onNick(RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)])}
                className="enamel-press flex min-h-11 items-center gap-1.5 rounded-xl border border-mango-dark/40 bg-mango px-3.5 font-mono text-xs font-bold uppercase text-espresso"
              >
                <Dices size={16} strokeWidth={2.5} aria-hidden="true" /> Roll
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onJoin}
            className="enamel-press min-h-13 rounded-2xl border border-teal-dark bg-teal py-4 font-mono text-base font-bold tracking-wider text-white shadow-md hover:bg-teal-dark"
          >
            JOIN THE PURGE
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="enamel-press min-h-11 rounded-xl border border-plate-border bg-white py-2.5 font-mono text-xs font-bold uppercase text-espresso md:self-start md:px-6"
      >
        ← Back to main menu
      </button>
    </main>
  );
}

export function HostGoneScreen({ code, onLeave }: { code: string; onLeave: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-4 px-4 py-6 md:max-w-xl">
      <BrandPlate />
      <div role="alert" className="sari-paper flex flex-col items-center p-6 md:p-8 text-center">
        <Ban size={36} strokeWidth={2.2} className="mb-3 text-crimson" aria-hidden="true" />
        <div className="w-full rounded-lg border border-crimson/30 bg-crimson/10 py-1.5 font-mono text-sm font-bold uppercase text-crimson">
          ROOM CLOSED
        </div>
        <p className="mt-3 text-xs leading-relaxed text-espresso/85">
          The driver has left or closed table <b>{code}</b>.
        </p>
      </div>
      <button
        type="button"
        onClick={onLeave}
        className="enamel-press min-h-12 rounded-xl border border-mango-dark/30 bg-mango py-3 font-mono text-xs font-bold uppercase text-espresso"
      >
        ← Back to main menu
      </button>
    </main>
  );
}

export default function LobbyScreen({
  code,
  humans,
  config,
  meId,
  isHost,
  hostGone,
  connectionStatus,
  onStart,
  onLeave,
}: {
  code: string;
  humans: HumanInfo[];
  config: GameConfig | null;
  meId: string;
  isHost: boolean;
  hostGone: boolean;
  connectionStatus?: ConnectionStatus;
  onStart: () => void;
  onLeave: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const qrDialogRef = useRef<HTMLDialogElement>(null);
  const reducedMotion = useReducedMotion();
  const total = humans.length;

  useEffect(() => {
    const dialog = qrDialogRef.current;
    if (!dialog) return;
    if (showQr) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [showQr]);

  if (hostGone) {
    return <HostGoneScreen code={code} onLeave={onLeave} />;
  }

  const joinUrl = typeof window !== "undefined" ? `${window.location.origin}/?room=${code}` : `?room=${code}`;

  const copy = async () => {
    const url = `${window.location.origin}/?room=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-4 px-4 pb-8 pt-5 md:max-w-4xl md:justify-center md:px-6 md:py-8 lg:max-w-5xl">
      <header className="flex items-center justify-between pt-1 md:pt-0">
        <div className="flex items-center gap-3">
          <h1 className="sign-dropshadow font-extrabold text-2xl tracking-tight text-espresso">KAHIT SAAN</h1>
          <span className="rounded-md border border-plate-border bg-white px-2 py-0.5 font-mono text-xs font-bold text-espresso/80 uppercase">
            LOBBY
          </span>
        </div>
        <button
          type="button"
          onClick={onLeave}
          className="hidden md:inline-flex enamel-press min-h-10 items-center rounded-xl border border-plate-border bg-white px-3.5 py-2 font-mono text-xs font-bold text-espresso/85 hover:border-espresso/30 hover:text-espresso"
        >
          ← Leave Jeepney
        </button>
      </header>

      {(connectionStatus === "offline" || connectionStatus === "error") && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-crimson/35 bg-crimson/10 px-3.5 py-2.5 font-mono text-xs font-bold text-crimson"
        >
          <WifiOff size={15} aria-hidden="true" />
          <span>
            {connectionStatus === "offline"
              ? "Offline — waiting for your connection to return."
              : "Realtime connection interrupted — attempting to reconnect."}
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col gap-4 md:grid md:flex-initial md:grid-cols-12 md:items-start md:gap-6">
        {/* Left Wing: Terminal Boarding Pass, Inline Desktop QR & Route Preview */}
        <div className="flex flex-col gap-4 md:col-span-5">
          {/* Terminal Boarding Pass */}
          <div className="enamel-plate flex flex-col items-center p-5 text-center">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-espresso/75">
              TERMINAL ROUTE CODE
            </div>
            <div className="sign-dropshadow my-1 font-mono text-4xl font-extrabold tracking-widest text-espresso">
              {code}
            </div>

            {/* Always-visible QR on PC/Tablet so friends can scan screen directly */}
            <div className="my-2.5 hidden md:flex flex-col items-center gap-1.5 border-y border-dashed border-plate-border py-3">
              <JeepneyQRCode url={joinUrl} size={148} />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-espresso/75">
                SCAN WITH PHONE TO SAKAY
              </span>
            </div>

            <div className="my-2 flex items-center justify-center gap-1.5 text-espresso/70 md:my-1.5">
              <div className="h-px w-10 bg-espresso/25" />
              <span className="font-mono text-xs font-bold">GC TICKET</span>
              <div className="h-px w-10 bg-espresso/25" />
            </div>
            <div className="flex w-full flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={copy}
                className="enamel-press inline-flex min-h-11 flex-1 md:flex-initial items-center justify-center gap-2 rounded-xl border border-mango-dark/40 bg-mango px-4 py-2.5 font-mono text-xs font-bold uppercase text-espresso shadow-xs hover:bg-amber-400"
              >
                <Copy size={16} strokeWidth={2.5} aria-hidden="true" /> {copied ? "COPIED ✔" : "COPY LINK"}
              </button>
              <button
                type="button"
                onClick={() => setShowQr(true)}
                className="enamel-press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-teal-dark bg-teal px-4 py-2.5 font-mono text-xs font-bold uppercase text-white shadow-xs hover:bg-teal-dark md:hidden"
              >
                <QrCode size={16} strokeWidth={2.5} aria-hidden="true" /> QR CODE
              </button>
            </div>
          </div>

          {/* Route & Spots Preview */}
          {config && (
            <div className="enamel-plate p-4">
              <div className="mb-2 flex items-center justify-between border-b border-plate-border/60 pb-1.5">
                <span className="font-mono text-xs font-bold uppercase text-espresso">{config.category}</span>
                <span className="font-mono text-xs font-bold text-teal">
                  {config.titles.length} SPOTS · {config.durationSeconds}S
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {config.titles.map((t) => (
                  <span
                    key={t}
                    className="rounded-lg border border-plate-border bg-milk px-2.5 py-1 font-mono text-xs font-bold text-espresso"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-3 border-t border-dashed border-plate-border pt-2 font-mono text-xs font-medium leading-relaxed text-espresso/80">
                {/* unslop-anything-ignore emoji-icon */}
                <div>RULES: 2x ❌ EKIS · 1x ❤️ BET</div>
                {/* unslop-anything-ignore emoji-icon */}
                <div className="text-espresso/75">(1❤️ cancels 2❌)</div>
              </div>
            </div>
          )}
        </div>

        {/* Right Stage: Passenger Roster Grid & Launch Dispatch */}
        <div className="flex flex-1 flex-col justify-between gap-4 md:col-span-7 md:min-h-0">
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold uppercase tracking-wider text-espresso">
              <span>PASSENGERS ON BOARD ({humans.length})</span>
              {humans.length < 2 && isHost && (
                <span className="rounded border border-crimson/30 bg-crimson/10 px-2 py-0.5 text-xs font-bold text-crimson">
                  NEED 2+ PLAYERS
                </span>
              )}
            </div>
            <ul className="grid grid-cols-1 gap-2 overflow-y-auto md:grid-cols-2 md:content-start md:gap-2.5 md:pr-1">
              {humans.map((h) => (
                <motion.li
                  key={h.id}
                  initial={reducedMotion ? false : { x: -8, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 0.18 }}
                  className="enamel-plate flex items-center gap-3 px-3.5 py-2.5 font-bold text-sm text-espresso"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-plate-border bg-mango/30 text-lg"
                  >
                    {h.avatar}
                  </span>
                  <span className="truncate">{h.name}</span>
                  {h.id === meId && (
                    <span className="ml-auto shrink-0 rounded border border-teal/30 bg-teal/10 px-2 py-0.5 font-mono text-xs font-bold text-teal">
                      YOU
                    </span>
                  )}
                </motion.li>
              ))}
              {humans.length === 0 && (
                <li className="enamel-plate p-4 text-center font-mono text-xs text-espresso/75 md:col-span-2">
                  Boarding passengers…
                </li>
              )}
            </ul>
          </div>

          {/* Bottom Launch Button */}
          <div className="flex flex-col gap-2">
            {isHost ? (
              <button
                type="button"
                disabled={total < 2}
                onClick={onStart}
                className="enamel-press flex min-h-13 items-center justify-center gap-2 rounded-2xl border border-teal-dark bg-teal py-4 font-mono text-base font-bold tracking-wider text-white shadow-md hover:bg-teal-dark disabled:bg-tin disabled:text-espresso/70"
              >
                <Play size={18} strokeWidth={2.5} aria-hidden="true" /> BYAHE NA! (START PURGE)
              </button>
            ) : (
              <div className="enamel-plate flex items-center justify-center gap-2 p-3.5 text-center font-mono text-xs font-bold text-espresso/85">
                <Hourglass size={15} strokeWidth={2.4} aria-hidden="true" />
                <span>Waiting for driver to start the trip…</span>
              </div>
            )}

            <button
              type="button"
              onClick={onLeave}
              className="min-h-11 self-center rounded-xl px-4 py-2.5 font-mono text-xs font-bold text-espresso/80 hover:text-espresso hover:underline md:hidden"
            >
              ← Leave Jeepney
            </button>
          </div>
        </div>
      </div>

      <dialog
        ref={qrDialogRef}
        aria-labelledby="lobby-qr-title"
        onCancel={(e) => {
          e.preventDefault();
          setShowQr(false);
        }}
        onClick={(e) => {
          if (e.target === qrDialogRef.current) setShowQr(false);
        }}
        className="jeepney-dialog m-auto w-[min(320px,calc(100vw-2rem))] overflow-visible bg-transparent p-0"
      >
        {showQr && (
          <div className="enamel-plate flex w-full flex-col items-center gap-3 p-5 text-center shadow-2xl">
            <div className="flex w-full items-center justify-between border-b border-plate-border/60 pb-2">
              <h2
                id="lobby-qr-title"
                className="font-mono text-xs font-bold uppercase tracking-wider text-espresso"
              >
                SCAN TO SAKAY · {code}
              </h2>
              <button
                type="button"
                aria-label="Close QR code"
                onClick={() => setShowQr(false)}
                // unslop-anything-ignore icon-tile
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-espresso/75 transition-colors hover:bg-espresso/10 hover:text-espresso"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="py-1">
              <JeepneyQRCode url={joinUrl} size={210} />
            </div>
            <p className="border-t border-dashed border-plate-border pt-2 font-mono text-xs font-medium text-espresso/85">
              Point phone camera to join table directly
            </p>
          </div>
        )}
      </dialog>
    </main>
  );
}
