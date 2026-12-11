"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Coffee, RefreshCw } from "lucide-react";
import { emitFx } from "@/lib/webgl-fx";

const KOFI_URL = "https://ko-fi.com/gabsamonte";

const DASHBOARD_SIGNS = [
  "BARYA LANG PO SA UMAGA",
  "LIBRE ANG SAKAY · KAPE LANG OK NA",
  "KATAS NG KAHIT SAAN",
  "GOD BLESS OUR TRIP",
] as const;

export default function KofiFarePlate() {
  const [signIndex, setSignIndex] = useState(0);
  const [tipped, setTipped] = useState(false);
  const [coinBurstId, setCoinBurstId] = useState(0);
  const [showDomCoin, setShowDomCoin] = useState(true);
  const reducedMotion = useReducedMotion();
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const triggerTipFeedback = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const handledByGl = emitFx({
      type: "coin",
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    setShowDomCoin(!handledByGl);
    setTipped(true);
    setCoinBurstId((id) => id + 1);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => setTipped(false), 2600);
  };

  return (
    <aside
      aria-label="Support the driver on Ko-fi"
      className="enamel-plate relative overflow-hidden"
    >
      <div aria-hidden="true" className="h-1 w-full bg-mango/45" />

      <div className="relative px-3.5 py-3 md:px-4 md:py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSignIndex((i) => (i + 1) % DASHBOARD_SIGNS.length)}
            aria-label={`Jeepney sign: ${DASHBOARD_SIGNS[signIndex]}. Tap to cycle sign.`}
            // unslop-anything-ignore icon-tile
            className="enamel-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-plate-border bg-milk/70 px-2.5 py-1.5 text-left font-mono text-xs font-bold uppercase tracking-wider text-espresso/85 transition-colors hover:border-espresso/30 hover:bg-milk hover:text-espresso focus-visible:border-espresso/30 focus-visible:bg-milk focus-visible:text-espresso"
          >
            <RefreshCw size={12} strokeWidth={2.4} className="shrink-0 text-espresso/75" aria-hidden="true" />
            <span aria-live="polite">{DASHBOARD_SIGNS[signIndex]}</span>
          </button>
          <span className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-espresso/75">
            KO-FI
          </span>
        </div>

        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-mono text-sm font-extrabold tracking-tight text-espresso">
              <Coffee size={15} strokeWidth={2.5} className="shrink-0 text-teal" aria-hidden="true" />
              <span>PANGKAPE NI DRIVER</span>
            </div>
            <p className="mt-0.5 text-xs leading-snug text-espresso/75">
              Libre ang byahe. Tip if it saved the barkada.
            </p>
          </div>

          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={triggerTipFeedback}
            aria-label="Bayad po! Support gabsamonte on Ko-fi (opens in a new tab)"
            className={`enamel-press inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-xs font-bold uppercase shadow-xs transition-colors sm:w-auto ${
              tipped
                ? "border-calamansi bg-calamansi text-white"
                : "border-mango-dark/50 bg-mango/25 text-espresso hover:bg-mango/40 focus-visible:bg-mango/40"
            }`}
          >
            <span>{tipped ? "SALAMAT PO!" : "BAYAD PO!"}</span>
            <ArrowUpRight size={14} strokeWidth={2.6} aria-hidden="true" />
          </a>
        </div>

        <AnimatePresence>
          {coinBurstId > 0 && tipped && !reducedMotion && (
            <motion.div
              key={coinBurstId}
              aria-hidden="true"
              initial={{ x: 12, y: 12, opacity: 0, scale: 0.7, rotate: 0 }}
              animate={{
                x: [12, 92, 168],
                y: [12, -16, 2],
                opacity: [0, 1, 1, 0],
                scale: [0.75, 1.15, 0.95],
                rotate: [0, 180, 360],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-1"
            >
              {showDomCoin && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-mango-dark bg-mango font-mono text-xs font-extrabold text-espresso shadow-xs">
                  ₱
                </span>
              )}
              <span className="rounded bg-espresso px-1.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-milk">
                PAKIABOT!
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
}
