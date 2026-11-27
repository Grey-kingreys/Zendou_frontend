import type { HubMethod } from "@/lib/types";
import { payerFieldMeta } from "@/lib/billing-hub";

/** Champ « identifiant du payeur » adapté au moyen (rien pour la carte). */
export default function PayerIdentifierField({
  id,
  method,
  value,
  onChange,
  error,
}: {
  id: string;
  method: HubMethod;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
}) {
  const meta = payerFieldMeta(method);
  if (!meta) return null;
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[12.5px] font-medium text-[#C5CACF]"
      >
        {meta.label}
      </label>
      <input
        id={id}
        type="text"
        inputMode={meta.inputMode}
        autoComplete={meta.inputMode === "tel" ? "tel" : "off"}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={meta.placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
        className="w-full rounded-lg border border-white/[0.09] bg-[#0E1013] px-3.5 py-2.5 text-[16px] text-[#EDEEF0] placeholder:text-[#5E646B] outline-none focus:border-[#5B7CFA]"
      />
      <p id={`${id}-help`} className="mt-1.5 text-[12px] text-[#70767D]">
        {meta.help}
      </p>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-[12.5px] text-[#FF9592]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
