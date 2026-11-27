"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import PayerIdentifierField from "@/components/dashboard/PayerIdentifierField";
import { ApiError } from "@/lib/api";
import {
  hubApi,
  hubErrorMessage,
  normalizePayerIdentifier,
  OTP_PATTERN,
} from "@/lib/billing-hub";
import {
  formatDateTimeShortFr,
  formatGnf,
  formatNumberFr,
} from "@/lib/format";
import type { HubMethod, Order } from "@/lib/types";

/** Relecture du GET de commande pendant l'attente. */
const POLL_INTERVAL_MS = 4000;
/** Au-delà, l'attente sur le téléphone n'est plus relue automatiquement. */
const WAIT_TIMEOUT_MS = 3 * 60 * 1000;

const PANEL =
  "rounded-2xl border border-white/[0.09] bg-[#0C0D0F] p-5 sm:p-8";
const BTN_PRIMARY =
  "rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-[13.5px] font-semibold text-[#F7F9FF] transition-opacity disabled:opacity-60";
const BTN_SECONDARY =
  "rounded-lg border border-white/[0.14] px-4 py-2.5 text-[13.5px] font-medium text-[#EDEEF0] transition-opacity disabled:opacity-40";
const ALERT =
  "rounded-lg border border-[#E5484D]/30 bg-[#E5484D]/10 px-3.5 py-2.5 text-[13.5px] text-[#FF9592]";

/** Ne redirige que vers une adresse https (le hub ne fournit rien d'autre). */
function isSafeRedirect(url: string | null): url is string {
  if (!url) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

export default function PaymentTrackingPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-[#9BA1A8]">Chargement...</p>}
    >
      <PaymentTracking />
    </Suspense>
  );
}

function PaymentTracking() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const cancelled = useSearchParams().get("annule") === "1";

  const [order, setOrder] = useState<Order | null>(null);
  const [methods, setMethods] = useState<HubMethod[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  // Début de la fenêtre de relecture automatique de l'écran WAIT.
  const [waitStartedAt, setWaitStartedAt] = useState(() => Date.now());
  const [stalled, setStalled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const next = order?.next ?? null;
  const redirectUrl = order?.redirectUrl ?? null;

  // Lecture initiale + moyens (libellés et type d'identifiant pour la relance).
  useEffect(() => {
    if (!id) return;
    let active = true;
    hubApi
      .getOrder(id)
      .then((data) => {
        if (!active) return;
        setOrder(data);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setLoadError(hubErrorMessage(err));
      });
    hubApi
      .methods()
      .then((data) => {
        if (active) setMethods(data.methods);
      })
      .catch(() => {
        // Sans la liste, la relance retombe sur un champ générique.
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Relecture périodique : WAIT (jusqu'à 3 min) et CONFIRMING (sans limite).
  useEffect(() => {
    if (!id || (next !== "WAIT" && next !== "CONFIRMING")) return;
    if (next === "WAIT" && stalled) return;
    const timer = setInterval(() => {
      if (next === "WAIT" && Date.now() - waitStartedAt > WAIT_TIMEOUT_MS) {
        setStalled(true);
        return;
      }
      hubApi
        .getOrder(id)
        .then((data) => setOrder(data))
        .catch(() => {
          // Erreur passagère : la prochaine relecture réessaie.
        });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [id, next, stalled, waitStartedAt]);

  // REDIRECT : on quitte Zendou pour le hub, sauf au retour d'une annulation.
  useEffect(() => {
    if (next === "REDIRECT" && !cancelled && isSafeRedirect(redirectUrl)) {
      window.location.assign(redirectUrl);
    }
  }, [next, redirectUrl, cancelled]);

  function applyOrder(updated: Order) {
    setOrder(updated);
    setStalled(false);
    setWaitStartedAt(Date.now());
  }

  async function handleRefresh() {
    if (!id) return;
    setRefreshing(true);
    try {
      applyOrder(await hubApi.getOrder(id));
      setLoadError(null);
    } catch (err) {
      setLoadError(hubErrorMessage(err));
    } finally {
      setRefreshing(false);
    }
  }

  if (notFound) {
    return (
      <Shell>
        <div className={PANEL}>
          <h2 className="mb-2 font-heading text-lg font-semibold text-[#EDEEF0]">
            Paiement introuvable
          </h2>
          <p className="mb-5 text-[13.5px] text-[#9BA1A8]">
            Cette commande n&rsquo;existe pas ou n&rsquo;appartient pas à votre
            compte.
          </p>
          <Link href="/dashboard/facturation" className={BTN_SECONDARY}>
            Retour à la facturation
          </Link>
        </div>
      </Shell>
    );
  }

  if (order === null) {
    return (
      <Shell>
        {loadError ? (
          <p className={ALERT} role="alert">
            {loadError}
          </p>
        ) : (
          <p className="text-sm text-[#9BA1A8]">Chargement...</p>
        )}
      </Shell>
    );
  }

  const method = methods.find((m) => m.id === order.method) ?? null;
  const methodLabel = method?.label ?? order.method;

  return (
    <Shell>
      <div className={PANEL}>
        <dl className="mb-6 grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-3">
          <Summary label="Pack">
            {formatNumberFr(order.credits)} crédits
          </Summary>
          <Summary label="Montant">{formatGnf(order.amountGnf)}</Summary>
          <Summary label="Moyen de paiement">{methodLabel}</Summary>
        </dl>

        {cancelled && next !== "DONE" && (
          <p className="mb-4 rounded-lg border border-[#F5A623]/30 bg-[#F5A623]/10 px-3.5 py-2.5 text-[13.5px] text-[#F5C177]">
            Vous avez annulé le paiement sur la page du prestataire.
          </p>
        )}

        {loadError && (
          <p className={`mb-4 ${ALERT}`} role="alert">
            {loadError}
          </p>
        )}

        {/* Un seul écran, choisi d'après `next` uniquement. */}
        <div aria-live="polite">
          <StatusScreen
            order={order}
            method={method}
            cancelled={cancelled}
            stalled={stalled}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            onOrder={applyOrder}
          />
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[640px]">
      <div className="mb-8">
        <Link
          href="/dashboard/facturation"
          className="mb-3 inline-block text-[13px] text-[#8AA4FF] hover:underline"
        >
          &larr; Facturation
        </Link>
        <h1 className="mb-1.5 font-heading text-2xl font-semibold text-[#EDEEF0]">
          Paiement
        </h1>
        <p className="text-sm text-[#9BA1A8]">
          Suivi de votre achat de crédits.
        </p>
      </div>
      {children}
    </div>
  );
}

function Summary({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] tracking-[0.02em] text-[#70767D] uppercase">
        {label}
      </dt>
      <dd className="break-words text-[#EDEEF0]">{children}</dd>
    </div>
  );
}

function ScreenTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 font-heading text-lg font-semibold text-[#EDEEF0]">
      {children}
    </h2>
  );
}

const TEXT = "mb-5 text-[13.5px] leading-relaxed text-[#9BA1A8] text-pretty";

function StatusScreen({
  order,
  method,
  cancelled,
  stalled,
  refreshing,
  onRefresh,
  onOrder,
}: {
  order: Order;
  method: HubMethod | null;
  cancelled: boolean;
  stalled: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOrder: (order: Order) => void;
}) {
  switch (order.next) {
    case "REDIRECT":
      return (
        <div>
          <ScreenTitle>
            {cancelled ? "Paiement non terminé" : "Redirection en cours"}
          </ScreenTitle>
          <p className={TEXT}>
            {cancelled
              ? "Vous pouvez reprendre le paiement sur la page du prestataire."
              : "Vous êtes redirigé vers la page de paiement sécurisée du prestataire."}
          </p>
          {isSafeRedirect(order.redirectUrl) && (
            <a href={order.redirectUrl} className={`inline-block ${BTN_PRIMARY}`}>
              {cancelled ? "Reprendre le paiement" : "Continuer vers le paiement"}
            </a>
          )}
        </div>
      );

    case "OTP":
      return <OtpScreen order={order} onOrder={onOrder} />;

    case "WAIT":
      return (
        <div>
          <ScreenTitle>Validez le paiement sur votre téléphone</ScreenTitle>
          {stalled ? (
            <>
              <p className={TEXT}>
                Paiement en cours de confirmation : vos crédits arriveront
                automatiquement.
              </p>
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className={BTN_SECONDARY}
              >
                {refreshing ? "Lecture..." : "Relire l'état du paiement"}
              </button>
            </>
          ) : (
            <p className={TEXT}>
              Confirmez la demande reçue par message USSD ou dans votre
              application {method?.label ?? "de paiement"}. Cette page se met à
              jour automatiquement.
            </p>
          )}
        </div>
      );

    case "CONFIRMING":
      return (
        <div>
          <ScreenTitle>Paiement confirmé</ScreenTitle>
          <p className={TEXT}>
            Paiement confirmé, crédits en cours d&rsquo;ajout. Cette page se
            met à jour automatiquement.
          </p>
        </div>
      );

    case "DONE":
      return (
        <div>
          <ScreenTitle>Paiement réussi</ScreenTitle>
          <p className={TEXT}>
            Vos {formatNumberFr(order.credits)} crédits ont été ajoutés à votre
            solde.
          </p>
          <Link href="/dashboard" className={`inline-block ${BTN_PRIMARY}`}>
            Aller au tableau de bord
          </Link>
        </div>
      );

    case "FAILED":
      return <FailedScreen order={order} method={method} onOrder={onOrder} />;

    default:
      return (
        <p className="text-[13.5px] text-[#9BA1A8]">
          État du paiement en cours de lecture...
        </p>
      );
  }
}

function OtpScreen({
  order,
  onOrder,
}: {
  order: Order;
  onOrder: (order: Order) => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = code.trim();
    if (!OTP_PATTERN.test(value)) {
      setError("Le code comporte de 4 à 6 chiffres.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      onOrder(await hubApi.sendOtp(order.id, value));
      setCode("");
    } catch (err) {
      setError(hubErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <ScreenTitle>Saisissez votre code</ScreenTitle>
      <p className={TEXT}>
        Entrez le code reçu pour valider le paiement avec votre compte.
      </p>
      <form
        method="post"
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <div>
          <label
            htmlFor="otp-code"
            className="mb-1.5 block text-[12.5px] font-medium text-[#C5CACF]"
          >
            Code de validation
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "otp-error" : undefined}
            className="w-full rounded-lg border border-white/[0.09] bg-[#0E1013] px-3.5 py-2.5 font-mono text-[16px] tracking-[0.2em] text-[#EDEEF0] outline-none focus:border-[#5B7CFA] sm:max-w-[240px]"
          />
          <p className="mt-1.5 text-[12px] text-[#70767D]">
            4 à 6 chiffres.
          </p>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className={`self-start ${BTN_PRIMARY}`}
        >
          {submitting ? "Validation..." : "Valider le code"}
        </button>
        {error && (
          <p id="otp-error" role="alert" className={ALERT}>
            {error}
          </p>
        )}
      </form>
    </div>
  );
}

function FailedScreen({
  order,
  method,
  onOrder,
}: {
  order: Order;
  method: HubMethod | null;
  onOrder: (order: Order) => void;
}) {
  const [identifier, setIdentifier] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const retryAfter = lockedUntil ?? order.retryAfter;
  const retryAfterMs = retryAfter ? new Date(retryAfter).getTime() : NaN;
  const locked = Number.isFinite(retryAfterMs) && retryAfterMs > now;

  // Réactive le bouton à l'heure dite sans rechargement.
  useEffect(() => {
    if (!locked) return;
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [locked]);

  const needsIdentifier = method === null || method.identifier !== "NONE";
  // Si la liste des moyens est indisponible, on se rabat sur un compte.
  const fieldMethod: HubMethod = method ?? {
    id: order.method,
    label: order.method,
    identifier: "ACCOUNT",
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || submitting) return;
    setError(null);
    setFieldError(null);

    let payerIdentifier: string | undefined;
    if (needsIdentifier) {
      const result = normalizePayerIdentifier(fieldMethod, identifier);
      if ("error" in result) {
        setFieldError(result.error);
        return;
      }
      payerIdentifier = result.value;
    }

    setSubmitting(true);
    try {
      onOrder(await hubApi.retry(order.id, payerIdentifier));
    } catch (err) {
      if (err instanceof ApiError && err.field === "payerIdentifier") {
        setFieldError(err.message);
      } else {
        if (err instanceof ApiError && err.retryAfter) {
          setLockedUntil(err.retryAfter);
          setNow(Date.now());
        }
        setError(hubErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <ScreenTitle>Le paiement n&rsquo;a pas abouti</ScreenTitle>
      <p className={TEXT}>
        {order.failureReason ??
          "Le paiement a échoué. Aucun crédit n'a été ajouté."}
      </p>

      {retryAfter && Number.isFinite(retryAfterMs) && (
        <p className="mb-4 rounded-lg border border-[#F5A623]/30 bg-[#F5A623]/10 px-3.5 py-2.5 text-[13.5px] text-[#F5C177]">
          {locked
            ? `Vous pourrez réessayer à partir de ${formatDateTimeShortFr(retryAfter)}.`
            : "Vous pouvez réessayer maintenant."}
        </p>
      )}

      <form
        method="post"
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        {needsIdentifier && (
          <PayerIdentifierField
            id="retry-identifier"
            method={fieldMethod}
            value={identifier}
            onChange={setIdentifier}
            error={fieldError}
          />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={locked || submitting}
            className={BTN_PRIMARY}
          >
            {submitting ? "Nouvelle tentative..." : "Réessayer"}
          </button>
          <Link href="/dashboard/facturation" className={BTN_SECONDARY}>
            Choisir un autre moyen
          </Link>
        </div>
        {error && (
          <p role="alert" className={ALERT}>
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
