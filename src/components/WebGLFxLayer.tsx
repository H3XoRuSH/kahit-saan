"use client";

import { useEffect, useRef } from "react";
import { registerFxHandler, WebGLFxEngine } from "@/lib/webgl-fx";

export default function WebGLFxLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      registerFxHandler(null);
      return;
    }

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let engine: WebGLFxEngine | null = null;
    let unavailable = false;

    const teardown = () => {
      if (engine) {
        engine.destroy();
        engine = null;
      }
      canvas.style.display = "none";
    };

    const onMotionChange = () => {
      if (mq.matches) teardown();
    };

    const onResize = () => {
      engine?.resize();
    };

    mq.addEventListener?.("change", onMotionChange);
    window.addEventListener("resize", onResize, { passive: true });

    // Lazy-initialize WebGL on the first particle burst so cold-load VRAM stays 0 on mobile webviews.
    registerFxHandler((event) => {
      if (mq.matches || unavailable) return false;
      if (!engine) {
        canvas.style.display = "block";
        const next = new WebGLFxEngine(canvas);
        if (!next.isReady()) {
          next.destroy();
          canvas.style.display = "none";
          unavailable = true;
          return false;
        }
        engine = next;
      }
      return engine.emit(event);
    });

    return () => {
      mq.removeEventListener?.("change", onMotionChange);
      window.removeEventListener("resize", onResize);
      registerFxHandler(null);
      teardown();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
      style={{ display: "none" }}
    />
  );
}
