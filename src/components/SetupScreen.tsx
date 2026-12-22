"use client";

import { useState } from "react";
import Image from "next/image";
import { Dices, Plus, ScanQrCode, X } from "lucide-react";
import QRScannerModal from "@/components/QRScannerModal";
import { PRESETS } from "@/lib/presets";
import { RANDOM_NICKNAMES } from "@/lib/nicknames";
import { useDefaultAlias } from "@/lib/identity";
import AliasTooltip from "@/components/AliasTooltip";
import type { GameConfig } from "@/lib/types";

interface Props {
  nickname: string;
  onNick: (n: string) => void;
  onCreate: (c: GameConfig) => void;
  onJoinCode: (code: string) => void;
}

/** Accepts "TARA-XXX", "KAIN-XXX", or just "xxx". */
function normalizeCode(raw: string): string {
  const s = raw.trim().toUpperCase().replace(/^(TARA|KAIN)-?/, "").replace(/[^A-Z0-9]/g, "");
  return `TARA-${s}`;
}

export default function SetupScreen({ nickname, onNick, onCreate, onJoinCode }: Props) {
  const [presetId, setPresetId] = useState("eat");
  const [options, setOptions] = useState<string[]>(PRESETS[0].options);
  const [duration, setDuration] = useState(45);
  const [code, setCode] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const defaultAlias = useDefaultAlias();

  const preset = PRESETS.find((p) => p.id === presetId)!;
  const clean = options.map((o) => o.trim()).filter(Boolean);
  const unique = new Set(clean.map((c) => c.toLowerCase())).size === clean.length;
  const valid = clean.length >= 4 && clean.length <= 8 && unique;
  const codeOk = normalizeCode(code).length >= 8;

  const cfg = (): GameConfig => ({
    category: preset.label,
    themeId: preset.id,
    titles: clean,
    durationSeconds: duration,
  });

  const pick = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!;
    setPresetId(id);
    setOptions([...p.options]);
  };

  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-col gap-4.5 px-4 pb-32 pt-5 md:grid md:min-h-dvh md:max-w-4xl md:grid-cols-12 md:content-center md:items-stretch md:gap-6 md:px-6 md:py-8 lg:max-w-5xl">
      {/* Left Wing: Brand Header, Quick Join, Alias & Category */}
      <div className="flex flex-col gap-4.5 md:col-span-5">
        <header className="flex flex-wrap items-center gap-3.5 pt-2 sm:flex-nowrap md:pt-0">
          <Image
            src="/icons/main-menu-icon.png"
            alt="Kahit Saan"
            width={76}
            height={76}
            className="h-19 w-19 shrink-0 rounded-2xl object-contain"
            priority
          />
          <div className="min-w-[min(12rem,100%)] flex-1">
            <h1 className="sign-dropshadow font-extrabold text-2xl sm:text-3xl leading-none tracking-tight text-espresso">
              KAHIT SAAN
            </h1>
            <p className="mt-1.5 text-xs font-semibold leading-snug text-espresso/80">
              Stop asking &quot;Kahit Saan&quot;. Ekis what you hate, kain what survives.
            </p>
          </div>
        </header>

        {/* Quick Join Stamped Voucher */}
        <section className="enamel-plate p-3.5 md:p-4">
          <label
            htmlFor="room-code-input"
            className="mb-2 block font-mono text-xs font-bold uppercase tracking-wider text-espresso"
          >
            HAVE A ROOM CODE?
          </label>
          <div className="flex flex-wrap gap-2">
            <div className="enamel-plate-sm relative flex min-w-[min(11rem,100%)] flex-1 items-center bg-milk focus-within:border-teal">
              <input
                id="room-code-input"
                type="text"
                autoComplete="off"
                value={code}
                maxLength={9}
                placeholder="TARA-XXX"
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && codeOk && onJoinCode(normalizeCode(code))}
                className="w-full min-w-0 rounded-[9px] bg-transparent py-2.5 pl-3.5 pr-11 font-mono text-base uppercase text-espresso placeholder:text-espresso/60 md:py-2.5 md:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                aria-label="Scan QR Code"
                title="Scan QR Code"
                // unslop-anything-ignore icon-tile
                className="absolute right-1 flex h-10 w-10 items-center justify-center rounded-lg text-espresso/75 transition-colors hover:bg-espresso/10 hover:text-espresso"
              >
                <ScanQrCode size={18} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              disabled={!codeOk}
              onClick={() => onJoinCode(normalizeCode(code))}
              className="enamel-press min-h-11 rounded-xl bg-teal px-5 font-mono text-xs md:text-sm font-bold uppercase text-white shadow-xs disabled:bg-tin disabled:text-espresso/70"
            >
              Join
            </button>
          </div>
          <QRScannerModal
            isOpen={showScanner}
            onClose={() => setShowScanner(false)}
            onScan={(scannedCode) => {
              setCode(scannedCode);
              onJoinCode(scannedCode);
            }}
          />
        </section>

        {/* Identity & Category Configuration */}
        <div className="sari-paper flex flex-col gap-4.5 p-4.5 md:flex-1 md:p-5">
          {/* Step 1: Host Nickname */}
          <section>
            <div className="mb-2 flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-espresso">
              <label htmlFor="host-alias-input">1 · YOUR BARKADA ALIAS</label>
              <AliasTooltip defaultAlias={defaultAlias} />
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                id="host-alias-input"
                type="text"
                autoComplete="nickname"
                value={nickname}
                placeholder={defaultAlias || "Your nickname"}
                title={`You will be introduced as ${defaultAlias} if no alias is entered`}
                maxLength={20}
                onChange={(e) => onNick(e.target.value)}
                className="enamel-plate-sm min-w-[min(10rem,100%)] flex-1 bg-white px-3 py-2.5 text-base text-espresso placeholder:text-espresso/60 focus:border-teal md:text-sm"
              />
              <button
                type="button"
                onClick={() => onNick(RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)])}
                className="enamel-press flex min-h-11 items-center gap-1.5 rounded-xl border border-mango-dark/40 bg-mango px-3.5 font-mono text-xs font-bold uppercase text-espresso shadow-xs"
              >
                <Dices size={16} strokeWidth={2.5} aria-hidden="true" /> Roll
              </button>
            </div>
          </section>

          <div className="border-t border-plate-border/60" />

          {/* Step 2: Decision Category Routes */}
          <section>
            <div className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-espresso">
              2 · PICK CATEGORY
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(8.5rem,100%),1fr))] gap-2">
              {PRESETS.map((p) => {
                const active = p.id === presetId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => pick(p.id)}
                    className={`enamel-press flex min-h-11 items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-xs font-bold leading-tight transition-colors md:px-3 md:py-3 ${
                      active
                        ? "border border-teal-dark bg-teal text-white shadow-sm"
                        : "border border-plate-border bg-white text-espresso hover:border-espresso/30"
                    }`}
                  >
                    <span className="shrink-0 text-base" aria-hidden="true">{p.emoji}</span>
                    <span className="min-w-0 break-words">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Right Stage: Route Spots, Timer & Boarding Trigger */}
      <div className="flex flex-col gap-4.5 md:col-span-7">
        <div className="sari-paper flex flex-col gap-5 p-4.5 md:flex-1 md:justify-between md:p-5">
          {/* Step 3: Route Stops / Contenders */}
          <section>
            <div className="mb-2.5 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider text-espresso">
              <span>3 · ROUTE SPOTS</span>
              <span className="rounded border border-plate-border bg-white px-2 py-0.5 font-mono text-xs font-bold text-espresso">
                {clean.length}/8
              </span>
            </div>
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-2.5">
              {options.map((o, i) => (
                <li key={i} className="flex flex-wrap items-stretch gap-1.5">
                  <span
                    aria-hidden="true"
                    className="flex w-9 shrink-0 items-center justify-center rounded-lg border border-plate-border bg-white font-mono text-xs font-bold text-teal"
                  >
                    0{i + 1}
                  </span>
                  <input
                    type="text"
                    aria-label={`Route spot ${i + 1}`}
                    value={o}
                    maxLength={24}
                    placeholder={`Spot #${i + 1}`}
                    onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
                    className="enamel-plate-sm min-w-[min(9rem,100%)] flex-1 bg-white px-3 py-2.5 text-base text-espresso placeholder:text-espresso/60 focus:border-teal md:text-sm"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${o.trim() || `spot ${i + 1}`}`}
                    onClick={() => setOptions(options.filter((_, j) => j !== i))}
                    disabled={options.length <= 4}
                    className="enamel-press flex min-h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-plate-border bg-white text-espresso hover:text-crimson disabled:opacity-40"
                  >
                    <X size={16} strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            {options.length < 8 && (
              <button
                type="button"
                onClick={() => setOptions([...options, ""])}
                // unslop-anything-ignore icon-tile
                className="enamel-press mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-calamansi/40 bg-calamansi/10 px-4 py-2.5 font-mono text-xs font-bold uppercase text-calamansi hover:bg-calamansi/20"
              >
                <Plus size={16} strokeWidth={2.5} aria-hidden="true" /> ADD SPOT (+1)
              </button>
            )}
            {!unique && (
              <p role="alert" className="mt-2 rounded-lg border border-crimson/30 bg-crimson/10 px-3 py-2 font-mono text-xs font-bold text-crimson">
                DUPLICATE SPOTS DETECTED! Make each option unique.
              </p>
            )}
          </section>

          <div className="flex flex-col gap-4.5">
            <div className="border-t border-plate-border/60" />

            {/* Step 4: Round Timer */}
            <section>
              <div className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-espresso">
                4 · ROUND TIMER
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[30, 45, 60].map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={duration === s}
                    onClick={() => setDuration(s)}
                    className={`enamel-press min-h-11 rounded-xl py-2.5 md:py-3 font-mono text-sm font-bold uppercase transition-colors ${
                      duration === s
                        ? "border border-espresso bg-espresso text-milk shadow-xs"
                        : "border border-plate-border bg-white text-espresso hover:border-espresso/30"
                    }`}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </section>

            {/* Sticky Bottom on Mobile, Static Inline on PC/Tablet */}
            <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[430px] border-t border-plate-border bg-milk px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-md md:static md:mx-0 md:max-w-none md:border-t-0 md:bg-transparent md:p-0 md:shadow-none">
              <button
                type="button"
                disabled={!valid}
                onClick={() => onCreate(cfg())}
                className="enamel-press flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border border-teal-dark bg-teal py-4 font-mono text-base font-bold tracking-wider text-white shadow-md hover:bg-teal-dark disabled:bg-tin disabled:text-espresso/60"
              >
                CREATE ROOM &amp; GET LINK
              </button>
            </div>
          </div>
        </div>
      </div>

      <footer className="flex items-center justify-center md:col-span-12">
        <a
          href="https://bygab.dev"
          aria-label="More projects on bygab.dev"
          title="bygab.dev"
          className="inline-flex min-h-11 items-center px-3 text-espresso/60 transition-colors hover:text-espresso focus-visible:text-espresso"
        >
          <svg
            className="h-4 w-auto fill-current translate-y-[1px]"
            viewBox="0 0 310 96"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M0 0h16v27q6-8 17-8c15 0 25 12 25 29S48 77 33 77q-12 0-17-9v7H0zm29 33c-8 0-13 6-13 15s5 15 13 15 13-6 13-15-5-15-13-15Z"
            />
            <path d="M55 21h17l12 34 11-34h17L90 78Q84 96 66 96h-7V83h6q8 0 10-8Z" />
            <path
              fillRule="evenodd"
              d="M151 21h16v48q0 27-30 27-23 0-27-18h17q2 6 11 6 13 0 13-14v-5q-6 8-17 8c-15 0-25-11-25-27 0-15 10-27 25-27q11 0 17 8zm-13 12c-8 0-13 5-13 13s5 14 13 14 13-6 13-14-5-13-13-13Z"
            />
            <path
              fillRule="evenodd"
              d="M211 75v-6q-6 8-19 8c-12 0-20-7-20-17 0-13 9-17 23-19l15-2v-1q0-7-10-7-9 0-10 7h-16q2-19 27-19 25 0 25 22v34zm-1-26-11 2q-11 1-11 8 0 6 9 6 13 0 13-13Z"
            />
            <path
              transform="translate(232 0)"
              fillRule="evenodd"
              d="M0 0h16v27q6-8 17-8c15 0 25 12 25 29S48 77 33 77q-12 0-17-9v7H0zm29 33c-8 0-13 6-13 15s5 15 13 15 13-6 13-15-5-15-13-15Z"
            />
            <path fill="var(--teal)" d="M295 60h15v15h-15z" />
          </svg>
        </a>
      </footer>
    </main>
  );
}
