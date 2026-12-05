import type { ReactNode } from "react";

/**
 * Case à cocher de permission d'une clé API : libellé, ce que la permission
 * permet, son risque (en orange) et une note facultative. Partagée par
 * `/dashboard/cles-api` et `/dashboard/assistants-ia`.
 */
export default function PermissionCheckbox({
  id,
  name,
  label,
  checked,
  disabled = false,
  onChange,
  use,
  risk,
  disabledNote,
  final = true,
}: {
  id: string;
  name: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  use: ReactNode;
  risk?: ReactNode;
  /** Explication affichée quand la case est désactivée. */
  disabledNote?: ReactNode;
  /** Ajoute la mention « réglage définitif ». */
  final?: boolean;
}) {
  const describedBy = [`${id}-use`, risk ? `${id}-risk` : null, final ? `${id}-final` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <label
      className={`flex items-start gap-2.5 rounded-lg border border-white/[0.09] bg-[#0E1013] px-3.5 py-2.5 text-[13.5px] ${
        disabled
          ? "cursor-not-allowed text-[#70767D]"
          : "cursor-pointer text-[#EDEEF0]"
      }`}
    >
      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy}
        className="mt-1 accent-[#5B7CFA]"
      />
      <div className="min-w-0">
        <span id={`${id}-label`}>{label}</span>
        <span
          id={`${id}-use`}
          className="mt-1 block text-[12.5px] leading-relaxed text-[#70767D]"
        >
          {use}
        </span>
        {risk && (
          <span
            id={`${id}-risk`}
            className="mt-1 block text-[12.5px] leading-relaxed text-[#F5C177]"
          >
            {risk}
          </span>
        )}
        {disabled && disabledNote && (
          <span className="mt-1 block text-[12.5px] leading-relaxed text-[#F5C177]">
            {disabledNote}
          </span>
        )}
        {final && (
          <span
            id={`${id}-final`}
            className="mt-1 block text-[12.5px] leading-relaxed text-[#70767D]"
          >
            Ce réglage est définitif : il ne pourra plus être modifié après la
            création.
          </span>
        )}
      </div>
    </label>
  );
}
