"use client";

import { useId, useState } from "react";
import { HelpCircle } from "lucide-react";

export default function AliasTooltip({ defaultAlias }: { defaultAlias: string }) {
  const [open, setOpen] = useState(false);
  const tipId = useId();

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        aria-label="Alias information"
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        // unslop-anything-ignore icon-tile
        className="-my-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-espresso/70 transition-colors hover:bg-espresso/10 hover:text-espresso focus:text-espresso"
      >
        <HelpCircle size={15} strokeWidth={2.5} aria-hidden="true" />
      </button>
      {open && (
        <span
          id={tipId}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 w-48 -translate-x-1/2 rounded-lg border border-espresso/20 bg-espresso p-2 text-center font-mono text-xs font-medium leading-tight text-milk shadow-lg normal-case tracking-normal"
        >
          You will be introduced as{" "}
          <strong className="text-mango">{defaultAlias || "Gutom …"}</strong>{" "}
          if no alias is entered.
          <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-espresso" />
        </span>
      )}
    </span>
  );
}
