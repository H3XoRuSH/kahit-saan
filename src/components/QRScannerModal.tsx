"use client";

import { useEffect, useRef, useState } from "react";
import QrScanner from "qr-scanner";
import { CameraOff, X } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
}

function extractRoomCode(raw: string): string | null {
  try {
    if (raw.includes("room=")) {
      const url = new URL(raw, window.location.origin);
      const room = url.searchParams.get("room");
      if (room) return room.toUpperCase();
    }
  } catch {}
  const clean = raw.trim().toUpperCase().replace(/^(TARA|KAIN)-?/, "").replace(/[^A-Z0-9]/g, "");
  return clean.length >= 3 ? `TARA-${clean}` : null;
}

export default function QRScannerModal({ isOpen, onClose, onScan }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !videoRef.current) return;
    setError(null);

    const scanner = new QrScanner(
      videoRef.current,
      (result) => {
        const detected = extractRoomCode(result.data);
        if (detected) {
          scanner.stop();
          onScan(detected);
          onClose();
        }
      },
      {
        preferredCamera: "environment",
        highlightScanRegion: true,
        highlightCodeOutline: true,
        maxScansPerSecond: 10,
      }
    );

    scanner.start().catch(() => {
      setError("Camera permission denied or camera unavailable.");
    });

    return () => {
      scanner.stop();
      scanner.destroy();
    };
  }, [isOpen, onScan, onClose, attempt]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="qr-scanner-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="jeepney-dialog m-auto w-[min(340px,calc(100vw-2rem))] overflow-visible bg-transparent p-0"
    >
      {isOpen && (
        <div className="enamel-plate flex w-full flex-col items-center gap-3 p-5 text-center shadow-2xl">
          <div className="flex w-full items-center justify-between border-b border-plate-border/60 pb-2">
            <h2
              id="qr-scanner-title"
              className="font-mono text-xs font-bold uppercase tracking-wider text-espresso"
            >
              SCAN JEEPNEY TICKET QR
            </h2>
            <button
              type="button"
              aria-label="Close QR scanner"
              onClick={onClose}
              // unslop-anything-ignore icon-tile
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-espresso/75 transition-colors hover:bg-espresso/10 hover:text-espresso"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-plate-border bg-espresso">
            {error ? (
              <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-4 text-milk">
                <CameraOff size={32} className="text-mango" aria-hidden="true" />
                <p className="font-mono text-xs leading-relaxed">{error}</p>
                <button
                  type="button"
                  onClick={() => setAttempt((a) => a + 1)}
                  className="enamel-press rounded-xl border border-mango-dark/40 bg-mango px-4 py-2 font-mono text-xs font-bold uppercase text-espresso"
                >
                  Retry Camera
                </button>
              </div>
            ) : (
              <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
            )}
          </div>

          <p className="font-mono text-xs text-espresso/80">
            Point camera at the host&apos;s QR code to hop on automatically
          </p>
        </div>
      )}
    </dialog>
  );
}
