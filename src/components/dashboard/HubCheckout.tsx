"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import PayerIdentifierField from "@/components/dashboard/PayerIdentifierField";
import { ApiError } from "@/lib/api";
import {
  hubApi,
  hubErrorMessage,
  normalizePayerIdentifier,
} from "@/lib/billing-hub";
import { formatGnf, formatNumberFr } from "@/lib/format";
import type { CreditPack, HubMethod, HubMethodId } from "@/lib/types";

/** Parcours d'achat par le hub : pack, moyen, identifiant, paiement. */
export default function HubCheckout({
  packs,
  methods,
}: {
  packs: CreditPack[];
  methods: HubMethod[];
}) {
  const router = useRouter();
  const [packId, setPackId] = useState(packs[0]?.id ?? "");
  const [methodId, setMethodId] = useState<HubMethodId>(methods[0].id);
  const [identifier, setIdentifier] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const method = methods.find((m) => m.id === methodId) ?? methods[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!packId || submitting) return;
    setError(null);
    setFieldError(null);

    let payerIdentifier: string | undefined;
    if (method.identifier !== "NONE") {
      const result = normalizePayerIdentifier(method, identifier);
      if ("error" in result) {
        setFieldError(result.error);
        return;
      }
      payerIdentifier = result.value;
    }

    setSubmitting(true);
    try {
      const order = await hubApi.createOrder({
        packId,
        method: method.id,
        ...(payerIdentifier !== undefined ? { payerIdentifier } : {}),
      });
      // Le suivi (et la redirection éventuelle) est piloté par `next`.
      router.push(
        `/dashboard/facturation/paiement/${encodeURIComponent(order.id)}`
      );
    } catch (err) {
      if (err instanceof ApiError && err.field === "payerIdentifier") {
        setFieldError(err.message);
      } else {
        setError(hubErrorMessage(err));
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-white/[0.09] bg-[#0C0D0F] p-5 sm:p-6">
      <form
        method="post"
        onSubmit={handleSubmit}
        className="flex flex-col gap-5"
      >
        <div>
          <label
            htmlFor="hub-pack"
            className="mb-1.5 block text-[12.5px] font-medium text-[#C5CACF]"
          >
            Pack
          </label>
          <select
            id="hub-pack"
            value={packId}
            onChange={(event) => setPackId(event.target.value)}
            className="w-full rounded-lg border border-white/[0.09] bg-[#0E1013] px-3.5 py-2.5 text-[16px] text-[#EDEEF0] outline-none focus:border-[#5B7CFA]"
          >
            {packs.map((pack) => (
              <option key={pack.id} value={pack.id}>
                {pack.label} ({formatNumberFr(pack.credits)} crédits,{" "}
                {formatGnf(pack.amountGnf)})
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-[12.5px] font-medium text-[#C5CACF]">
            Moyen de paiement
          </legend>
          <div className="flex flex-wrap gap-2">
            {methods.map((m) => {
              const active = m.id === methodId;
              return (
                <label
                  key={m.id}
                  className={`cursor-pointer rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-colors focus-within:ring-2 focus-within:ring-[#5B7CFA]/60 ${
                    active
                      ? "border-[#5B7CFA]/50 bg-[#5B7CFA]/10 text-[#EDEEF0]"
                      : "border-white/[0.09] text-[#9BA1A8] hover:text-[#EDEEF0]"
                  }`}
                >
                  <input
                    type="radio"
                    name="hub-method"
                    value={m.id}
                    checked={active}
                    onChange={() => {
                      setMethodId(m.id);
                      setIdentifier("");
                      setFieldError(null);
                    }}
                    className="sr-only"
                  />
                  {m.label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <PayerIdentifierField
          id="hub-identifier"
          method={method}
          value={identifier}
          onChange={setIdentifier}
          error={fieldError}
        />

        {method.id === "CARD" && (
          <p className="text-[13px] text-[#9BA1A8]">
            Vous serez redirigé vers une page sécurisée pour saisir les
            informations de votre carte.
          </p>
        )}
        {method.id === "SOUTRA_MONEY" && (
          <p className="text-[13px] text-[#9BA1A8]">
            Vous serez redirigé vers Soutra Money pour valider le paiement.
          </p>
        )}

        <button
          type="submit"
          disabled={!packId || submitting}
          className="self-start rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-[13.5px] font-semibold text-[#F7F9FF] transition-opacity disabled:opacity-60"
        >
          {submitting ? "Création du paiement..." : "Payer"}
        </button>

        <div aria-live="polite">
          {error && (
            <p className="rounded-lg border border-[#E5484D]/30 bg-[#E5484D]/10 px-3.5 py-2.5 text-[13.5px] text-[#FF9592]">
              {error}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
