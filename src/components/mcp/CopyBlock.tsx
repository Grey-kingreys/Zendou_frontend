"use client";

import { useState } from "react";

/**
 * Bloc de code avec bouton « Copier ». Responsive : le conteneur est
 * `min-w-0 max-w-full` (il peut rétrécir dans un parent flex ou grid) et le
 * `<pre>` défile horizontalement en interne (`overflow-x-auto`) sans jamais
 * élargir la page. Le texte reste sur une ligne (`whitespace-pre`) pour que
 * le JSON copié garde sa forme.
 */
export default function CopyBlock({
  code,
  label,
}: {
  code: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Presse-papiers indisponible : le bloc reste sélectionnable à la main.
    }
  }

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-xl border border-white/[0.09] bg-[#0E1013]">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3.5 py-1.5">
        <span className="min-w-0 truncate font-mono text-[11.5px] text-[#70767D]">
          {label ?? ""}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="shrink-0 rounded-md border border-white/[0.14] px-2.5 py-1 text-[12px] font-medium text-[#EDEEF0] transition-colors hover:bg-white/[0.05]"
        >
          {copied ? "Copié" : "Copier"}
        </button>
      </div>
      <pre className="m-0 max-w-full overflow-x-auto px-4 py-3.5 font-mono text-[12.5px] leading-[1.75] whitespace-pre text-[#C5CACF]">
        {code}
      </pre>
    </div>
  );
}
