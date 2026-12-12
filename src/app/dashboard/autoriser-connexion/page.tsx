"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PermissionCheckbox from "@/components/dashboard/PermissionCheckbox";
import { api, ApiError } from "@/lib/api";

/** Réponse de GET /v1/oauth/requests/:id. */
interface ConsentView {
  clientName: string;
  redirectHost: string;
  isLoopback: boolean;
  verifiedClient: boolean;
  requested: {
    canRead: boolean;
    canSend: boolean;
    canManageDomains: boolean;
  };
}

/**
 * Page de consentement OAuth du serveur MCP distant.
 *
 * Une application (Claude, Claude Code...) redirige ici via
 * `GET /oauth/authorize` de l'API. La page vit sous `/dashboard` : le proxy
 * impose donc la connexion avant de l'afficher et ramène ici ensuite.
 * Autoriser crée une clé API à usage MCP avec les permissions cochées, visible
 * et révocable dans « Assistants IA » ; le navigateur repart ensuite vers
 * l'application avec un code à usage unique.
 *
 * `useSearchParams` impose une frontière `<Suspense>` (voir connexion/page.tsx).
 */
export default function AutoriserConnexionPage() {
  return (
    <Suspense fallback={null}>
      <Consent />
    </Suspense>
  );
}

function Consent() {
  const searchParams = useSearchParams();
  const requestId = searchParams.get("demande");
  const [view, setView] = useState<ConsentView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [canRead, setCanRead] = useState(true);
  const [canSend, setCanSend] = useState(false);
  const [canManageDomains, setCanManageDomains] = useState(true);

  useEffect(() => {
    if (!requestId) return;
    let cancelled = false;
    api
      .get<ConsentView>(`/v1/oauth/requests/${encodeURIComponent(requestId)}`)
      .then((data) => {
        if (cancelled) return;
        setView(data);
        // L'envoi n'est jamais pré-coché, même demandé : c'est la permission
        // qui coûte des crédits et engage la réputation des domaines.
        setCanRead(data.requested.canRead);
        setCanManageDomains(data.requested.canManageDomains);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : "Impossible de charger la demande de connexion."
        );
      });
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const shownLoadError = requestId
    ? loadError
    : "Lien de connexion incomplet. Relancez la connexion depuis votre application.";
  const noPermission = !canRead && !canSend && !canManageDomains;

  async function decide(action: "approve" | "deny") {
    if (!requestId) return;
    setError(null);
    setBusy(true);
    try {
      const path = `/v1/oauth/requests/${encodeURIComponent(requestId)}/${action}`;
      const { redirectUrl } =
        action === "approve"
          ? await api.post<{ redirectUrl: string }>(path, {
              canRead,
              canSend,
              canManageDomains,
            })
          : await api.post<{ redirectUrl: string }>(path, {});
      window.location.href = redirectUrl;
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Une erreur est survenue. Réessayez."
      );
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className="mb-1.5 font-heading text-2xl font-semibold text-[#EDEEF0]">
        Autoriser une connexion
      </h1>
      <p className="mb-6 text-sm text-[#9BA1A8]">
        Une application demande l&apos;accès à votre compte Zendou.
      </p>

      {shownLoadError && (
        <p className="rounded-lg border border-[#E5484D]/30 bg-[#E5484D]/10 px-3.5 py-2.5 text-[13px] text-[#FF9592]">
          {shownLoadError}
        </p>
      )}

      {view && (
        <div className="rounded-2xl border border-white/[0.09] bg-[#0C0D0F] p-6">
          <p className="mb-1 font-heading text-base font-semibold text-[#EDEEF0] break-words">
            {view.clientName}
          </p>
          {!view.verifiedClient && (
            <p className="mb-3 rounded-lg border border-[#F5A623]/30 bg-[#F5A623]/10 px-3.5 py-2.5 text-[13px] text-[#F5C177]">
              Application non vérifiée : son nom est déclaré par l&apos;application elle-même et peut
              imiter un service connu. N&apos;autorisez que si vous reconnaissez l&apos;adresse de retour
              ci-dessous et que vous venez de lancer cette connexion.
            </p>
          )}
          <p className="mb-4 text-[13.5px] text-[#9BA1A8]">
            Après votre accord, vous serez renvoyé vers{" "}
            <span className="font-medium text-[#EDEEF0] break-all">{view.redirectHost}</span>.
          </p>

          {view.isLoopback && (
            <p className="mb-4 rounded-lg border border-[#F5A623]/30 bg-[#F5A623]/10 px-3.5 py-2.5 text-[13px] text-[#F5C177]">
              Cette application tourne sur votre propre ordinateur (Claude Code ou un outil en ligne de
              commande). N&apos;autorisez que si vous venez de lancer cette connexion vous-même.
            </p>
          )}

          <p className="mb-3 text-[13.5px] leading-relaxed text-[#9BA1A8]">
            Une clé API réservée à cette application sera créée avec les permissions cochées. Vous la
            retrouverez dans Assistants IA, où vous pourrez la révoquer à tout moment pour couper
            l&apos;accès.
          </p>

          <div className="mb-4 flex flex-col gap-2.5">
            <PermissionCheckbox
              id="oauth-can-read"
              name="canRead"
              label="Lecture"
              checked={canRead}
              onChange={setCanRead}
              use="L'application peut lire votre solde, le journal des envois, vos domaines et l'historique des crédits."
              risk="Les destinataires et les sujets de vos envois lui sont visibles."
            />
            <PermissionCheckbox
              id="oauth-can-manage-domains"
              name="canManageDomains"
              label="Gestion des domaines"
              checked={canManageDomains}
              onChange={setCanManageDomains}
              use="L'application peut ajouter un domaine et lancer sa vérification. Jamais de suppression."
              risk="Elle pourrait ajouter des domaines à votre compte sans que vous l'ayez demandé."
            />
            <PermissionCheckbox
              id="oauth-can-send"
              name="canSend"
              label="Envoi"
              checked={canSend}
              onChange={setCanSend}
              use="L'application peut envoyer des emails depuis vos domaines vérifiés, ce qui consomme des crédits."
              risk="Un assistant peut être manipulé par un contenu qu'il lit (email, page web, fichier). Ne cochez cette case que si vous validez chaque envoi avant qu'il parte."
            />
          </div>

          {noPermission && (
            <p className="mb-4 text-[13px] text-[#F5C177]">
              Cochez au moins une permission pour autoriser la connexion.
            </p>
          )}

          {error && (
            <p className="mb-4 rounded-lg border border-[#E5484D]/30 bg-[#E5484D]/10 px-3.5 py-2.5 text-[13px] text-[#FF9592]">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => decide("approve")}
              disabled={busy || noPermission}
              className="rounded-lg bg-[#5B7CFA] px-4 py-2.5 text-[13.5px] font-semibold text-[#F7F9FF] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Autoriser
            </button>
            <button
              type="button"
              onClick={() => decide("deny")}
              disabled={busy}
              className="rounded-lg border border-white/[0.12] px-4 py-2.5 text-[13.5px] font-semibold text-[#EDEEF0] transition-colors hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Refuser
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
