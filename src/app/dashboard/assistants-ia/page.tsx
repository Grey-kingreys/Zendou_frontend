"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Badge from "@/components/dashboard/Badge";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import PermissionCheckbox from "@/components/dashboard/PermissionCheckbox";
import ScopeBadge from "@/components/dashboard/ScopeBadge";
import ScopePicker, {
  DEFAULT_SCOPE,
  isScopeValid,
  scopeToBody,
  type ScopeValue,
} from "@/components/dashboard/ScopePicker";
import McpConfigPanel from "@/components/mcp/McpConfigPanel";
import { api, ApiError } from "@/lib/api";
import { formatDateTimeShortFr } from "@/lib/format";
import type {
  ApiKeySummary,
  CreateApiKeyBody,
  CreateApiKeyResponse,
  RotateApiKeyResponse,
} from "@/lib/types";

type RevealedSecret =
  | { kind: "created"; data: CreateApiKeyResponse }
  | { kind: "rotated"; data: RotateApiKeyResponse };

function PermissionBadges({ apiKey }: { apiKey: ApiKeySummary }) {
  return (
    <>
      {apiKey.canRead === true && <Badge color="blue" label="Lecture" />}
      {apiKey.canSend !== false ? (
        <Badge color="orange" label="Envoi" />
      ) : (
        <Badge color="gray" label="Sans envoi" />
      )}
      {apiKey.canManageDomains === true && (
        <Badge color="blue" label="Gestion des domaines" />
      )}
    </>
  );
}

export default function DashboardAssistantsIaPage() {
  const [keys, setKeys] = useState<ApiKeySummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [scope, setScope] = useState<ScopeValue>(DEFAULT_SCOPE);
  const [canRead, setCanRead] = useState(true);
  const [canSend, setCanSend] = useState(false);
  const [canManageDomains, setCanManageDomains] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createForbidden, setCreateForbidden] = useState(false);

  const [revealedSecret, setRevealedSecret] = useState<RevealedSecret | null>(
    null
  );

  const [revokeTarget, setRevokeTarget] = useState<ApiKeySummary | null>(null);
  const [revoking, setRevoking] = useState(false);
  const [rotateTarget, setRotateTarget] = useState<ApiKeySummary | null>(null);
  const [rotating, setRotating] = useState(false);
  const [purgeTarget, setPurgeTarget] = useState<ApiKeySummary | null>(null);
  const [purging, setPurging] = useState(false);

  async function loadKeys() {
    try {
      const data = await api.get<ApiKeySummary[]>("/v1/api-keys");
      setKeys(data.filter((key) => key.purpose === "MCP"));
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de joindre le serveur."
      );
    }
  }

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const data = await api.get<ApiKeySummary[]>("/v1/api-keys");
        if (!active) return;
        setKeys(data.filter((key) => key.purpose === "MCP"));
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Impossible de joindre le serveur."
        );
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const scopeIsSelection = scope.mode === "selected";
  const manageDomainsChecked = canManageDomains && !scopeIsSelection;
  const noPermission = !canRead && !canSend && !manageDomainsChecked;

  function resetForm() {
    setName("");
    setScope(DEFAULT_SCOPE);
    setCanRead(true);
    setCanSend(false);
    setCanManageDomains(false);
    setCreateError(null);
    setCreateForbidden(false);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);
    setCreateForbidden(false);
    setCreating(true);

    try {
      const body: CreateApiKeyBody = {
        name: name.trim(),
        purpose: "MCP",
        ...scopeToBody(scope),
        canRead,
        canSend,
        canManageDomains: manageDomainsChecked,
      };
      const created = await api.post<CreateApiKeyResponse>("/v1/api-keys", body);
      setRevealedSecret({ kind: "created", data: created });
      setFormOpen(false);
      resetForm();
      loadKeys();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setCreateForbidden(true);
      } else {
        setCreateError(
          err instanceof ApiError
            ? err.message
            : "Impossible de joindre le serveur."
        );
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke() {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await api.del(`/v1/api-keys/${revokeTarget.id}`);
      setRevokeTarget(null);
      loadKeys();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de joindre le serveur."
      );
      setRevokeTarget(null);
    } finally {
      setRevoking(false);
    }
  }

  async function handleRotate() {
    if (!rotateTarget) return;
    setRotating(true);
    try {
      const rotated = await api.post<RotateApiKeyResponse>(
        `/v1/api-keys/${rotateTarget.id}/rotate`
      );
      setRevealedSecret({ kind: "rotated", data: rotated });
      setRotateTarget(null);
      loadKeys();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de joindre le serveur."
      );
      setRotateTarget(null);
    } finally {
      setRotating(false);
    }
  }

  async function handlePurge() {
    if (!purgeTarget) return;
    setPurging(true);
    try {
      await api.del(`/v1/api-keys/${purgeTarget.id}/purge`);
      setPurgeTarget(null);
      loadKeys();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de joindre le serveur."
      );
      setPurgeTarget(null);
    } finally {
      setPurging(false);
    }
  }

  // Permissions affichées avec le secret : la création les porte ; la rotation
  // les conserve sans les renvoyer, on les relit dans la liste.
  const revealedKey: ApiKeySummary | CreateApiKeyResponse | null = revealedSecret
    ? revealedSecret.kind === "created"
      ? revealedSecret.data
      : (keys?.find((key) => key.id === revealedSecret.data.id) ?? null)
    : null;

  return (
    <div className="mx-auto max-w-[880px]">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="mb-1.5 font-heading text-2xl font-semibold text-[#EDEEF0]">
            Assistants IA (MCP)
          </h1>
          <p className="text-sm text-[#9BA1A8]">
            Connectez Claude, Cursor ou un autre assistant à votre compte
            Zendou.
          </p>
        </div>
        {!revealedSecret && (
          <button
            type="button"
            onClick={() => {
              setFormOpen((open) => !open);
              resetForm();
            }}
            className="shrink-0 rounded-lg bg-[#5B7CFA] px-4 py-2.5 text-[13.5px] font-semibold text-[#F7F9FF] transition-opacity hover:opacity-90"
          >
            {formOpen ? "Annuler" : "Nouvelle clé"}
          </button>
        )}
      </div>

      <div className="mb-6 rounded-2xl border border-white/[0.09] bg-[#0C0D0F] p-6">
        <h2 className="mb-2 font-heading text-base font-semibold text-[#EDEEF0]">
          À quoi ça sert ?
        </h2>
        <p className="mb-3 text-[13.5px] leading-relaxed text-[#9BA1A8] text-pretty">
          MCP (Model Context Protocol) permet à un assistant IA d&rsquo;utiliser
          Zendou comme un outil. Selon les permissions de la clé, il pourra
          consulter votre solde, lire le journal des envois et vos domaines,
          ajouter et vérifier un domaine, et envoyer un email. Le serveur MCP
          tourne sur votre machine ; toutes les règles (domaine vérifié,
          portée, crédits) restent appliquées par Zendou.
        </p>
        <p className="text-[13.5px] leading-relaxed text-[#9BA1A8] text-pretty">
          Créez une clé dédiée à l&rsquo;assistant, puis collez la
          configuration affichée dans votre client. Détails dans{" "}
          <Link
            href="/docs/mcp"
            className="font-medium text-[#8AA4FF] underline underline-offset-2"
          >
            la documentation MCP
          </Link>
          .
        </p>
      </div>

      {revealedSecret && (
        <div className="mb-6 min-w-0 rounded-2xl border border-[#5B7CFA]/35 bg-[linear-gradient(180deg,rgba(91,124,250,0.08),rgba(91,124,250,0.01))] p-4 sm:p-6">
          <p className="mb-1 font-heading text-base font-semibold text-[#EDEEF0]">
            {revealedSecret.kind === "created"
              ? `Clé « ${revealedSecret.data.name} » créée`
              : `Clé « ${revealedSecret.data.name} » réinitialisée`}
          </p>
          <p className="mb-3 text-[13.5px] text-[#9BA1A8]">
            Copiez-la maintenant : elle ne sera plus jamais affichée en
            entier.
          </p>
          {revealedKey && (
            <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2 text-[13px] text-[#9BA1A8]">
              <span>Portée :</span>
              <ScopeBadge
                domainScope={revealedKey.domainScope}
                domains={revealedKey.domains}
              />
              <PermissionBadges apiKey={revealedKey as ApiKeySummary} />
            </div>
          )}
          <div className="mb-4 flex min-w-0 flex-col gap-2 rounded-lg border border-white/[0.09] bg-[#0E1013] p-4 sm:flex-row sm:items-center sm:justify-between">
            <code className="min-w-0 flex-1 truncate font-mono text-[14px] text-[#EDEEF0]">
              {revealedSecret.data.key}
            </code>
            <button
              type="button"
              onClick={() =>
                navigator.clipboard.writeText(revealedSecret.data.key)
              }
              className="shrink-0 rounded-lg border border-white/[0.14] px-3.5 py-2 text-[13px] font-medium text-[#EDEEF0] transition-opacity hover:opacity-90"
            >
              Copier
            </button>
          </div>
          {revealedSecret.kind === "rotated" && (
            <p className="mb-4 rounded-lg border border-[#E5484D]/30 bg-[#E5484D]/10 px-3.5 py-2.5 text-[13px] text-[#FF9592]">
              L’ancienne clé a cessé de fonctionner immédiatement. Remplacez
              la clé dans la configuration de votre assistant par la
              configuration ci-dessous.
            </p>
          )}
          <p className="mb-5 rounded-lg border border-[#F5A623]/30 bg-[#F5A623]/10 px-3.5 py-2.5 text-[13px] text-[#F5C177]">
            Cette clé ne sera plus affichée. Conservez-la maintenant : la
            configuration ci-dessous la contient aussi, et disparaîtra avec
            elle.
          </p>

          <h3 className="mb-3 font-heading text-[15px] font-semibold text-[#EDEEF0]">
            Configuration prête à copier
          </h3>
          <div className="mb-5">
            <McpConfigPanel apiKey={revealedSecret.data.key} />
          </div>

          <button
            type="button"
            onClick={() => setRevealedSecret(null)}
            className="rounded-lg bg-[#5B7CFA] px-4 py-2.5 text-[13.5px] font-semibold text-[#F7F9FF] transition-opacity hover:opacity-90"
          >
            J’ai copié la clé
          </button>
        </div>
      )}

      {formOpen && !revealedSecret && (
        <form
          method="post"
          onSubmit={handleCreate}
          className="mb-6 rounded-2xl border border-white/[0.09] bg-[#0C0D0F] p-6"
        >
          <label
            htmlFor="mcp-key-name"
            className="mb-1.5 block text-[13px] font-medium text-[#C5CACF]"
          >
            Nom de la clé
          </label>
          <p className="mb-3 text-[12.5px] text-[#70767D]">
            Un nom qui vous aidera à la reconnaître (ex. « Claude Desktop sur
            mon portable »).
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="mcp-key-name"
              name="name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Claude Desktop"
              className="w-full flex-1 rounded-lg border border-white/[0.09] bg-[#0E1013] px-3.5 py-2.5 text-[16px] text-[#EDEEF0] placeholder:text-[#5E646B] outline-none transition-colors focus:border-[#5B7CFA] focus:ring-1 focus:ring-[#5B7CFA]"
            />
            <button
              type="submit"
              disabled={
                creating || !name.trim() || !isScopeValid(scope) || noPermission
              }
              className="shrink-0 rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-[13.5px] font-semibold text-[#F7F9FF] transition-opacity disabled:opacity-60"
            >
              {creating ? "Création…" : "Créer la clé"}
            </button>
          </div>
          <ScopePicker
            value={scope}
            onChange={(next) => {
              setScope(next);
              if (next.mode === "selected") setCanManageDomains(false);
            }}
            noun="cette clé"
          />

          <div className="mt-4 flex flex-col gap-3">
            <PermissionCheckbox
              id="mcp-can-read"
              name="canRead"
              label="Lecture"
              checked={canRead}
              onChange={setCanRead}
              use="L'assistant peut lire votre solde, le journal des envois, vos domaines et l'historique des crédits."
              risk="Si la clé fuit, les destinataires et les sujets des envois de sa portée sont exposés."
            />
            <PermissionCheckbox
              id="mcp-can-send"
              name="canSend"
              label="Envoi"
              checked={canSend}
              onChange={setCanSend}
              use="L'assistant peut envoyer des emails depuis vos domaines vérifiés, ce qui consomme des crédits."
              risk="Un assistant peut être manipulé par un contenu qu'il lit (email, page web, fichier). Ne cochez cette case que si vous validez chaque envoi avant qu'il parte."
            />
            <PermissionCheckbox
              id="mcp-can-manage-domains"
              name="canManageDomains"
              label="Gestion des domaines"
              checked={manageDomainsChecked}
              disabled={scopeIsSelection}
              onChange={setCanManageDomains}
              use="L'assistant peut ajouter un domaine et lancer sa vérification (10 ajouts par heure au plus). Jamais de suppression."
              risk="Il pourrait ajouter des domaines à votre compte sans que vous l'ayez demandé."
              disabledNote="Indisponible avec une sélection de domaines : cette permission est réservée aux clés valables pour tous les domaines."
            />
          </div>

          {noPermission && (
            <p className="mt-3 text-[13px] text-[#F5C177]">
              Cochez au moins une permission : une clé doit en avoir une.
            </p>
          )}
          {createForbidden && (
            <p className="mt-3 rounded-lg border border-[#F5A623]/30 bg-[#F5A623]/10 px-3.5 py-2.5 text-[13.5px] text-[#F5C177]">
              Confirmez votre adresse email avant de créer une clé API.{" "}
              <Link
                href="/confirmez-votre-email"
                className="font-medium underline underline-offset-2"
              >
                Renvoyer le lien de confirmation
              </Link>
            </p>
          )}
          {createError && !createForbidden && (
            <p className="mt-3 rounded-lg border border-[#E5484D]/30 bg-[#E5484D]/10 px-3.5 py-2.5 text-[13.5px] text-[#FF9592]">
              {createError}
            </p>
          )}
        </form>
      )}

      {error && (
        <p className="mb-6 rounded-lg border border-[#E5484D]/30 bg-[#E5484D]/10 px-3.5 py-2.5 text-[13.5px] text-[#FF9592]">
          {error}
        </p>
      )}

      {keys === null && !error && (
        <p className="text-sm text-[#9BA1A8]">Chargement…</p>
      )}

      {keys !== null && keys.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/[0.13] bg-white/[0.015] px-8 py-16 text-center">
          <h2 className="mb-2 font-heading text-lg font-semibold text-[#EDEEF0]">
            Aucune clé pour un assistant IA
          </h2>
          <p className="mx-auto max-w-[420px] text-sm leading-relaxed text-[#9BA1A8] text-pretty">
            Créez une clé dédiée pour connecter votre assistant à Zendou.
          </p>
        </div>
      )}

      {keys !== null && keys.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0C0D0F] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[12px] tracking-[0.02em] text-[#70767D] uppercase">
                    <th className="px-4 py-3 font-medium">Nom</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">
                      Préfixe
                    </th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">
                      Créée le
                    </th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">
                      Dernière utilisation
                    </th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">
                      Statut
                    </th>
                    <th className="sticky right-0 z-10 bg-[#0C0D0F] px-3 py-3 font-medium whitespace-nowrap shadow-[-8px_0_12px_-6px_rgba(0,0,0,0.55)]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {keys.map((key) => (
                    <tr
                      key={key.id}
                      className="border-b border-white/[0.05] last:border-b-0"
                    >
                      <td className="px-4 py-3.5 font-medium text-[#EDEEF0]">
                        {key.name}
                        <div className="mt-1.5 max-w-[240px] font-normal">
                          <ScopeBadge
                            domainScope={key.domainScope}
                            domains={key.domains}
                          />
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5 font-normal">
                          <PermissionBadges apiKey={key} />
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-mono whitespace-nowrap text-[#9BA1A8]">
                        {key.prefix}…
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-[#9BA1A8]">
                        {formatDateTimeShortFr(key.createdAt)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-[#9BA1A8]">
                        {formatDateTimeShortFr(key.lastUsedAt)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {key.revokedAt ? (
                          <Badge color="red" label="Révoquée" />
                        ) : (
                          <Badge color="green" label="Active" />
                        )}
                      </td>
                      <td className="sticky right-0 z-10 bg-[#0C0D0F] px-3 py-3.5 shadow-[-8px_0_12px_-6px_rgba(0,0,0,0.55)]">
                        <div className="flex justify-end gap-1.5">
                          {!key.revokedAt && (
                            <>
                              <button
                                type="button"
                                onClick={() => setRotateTarget(key)}
                                className="rounded-lg border border-white/[0.14] px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap text-[#EDEEF0] transition-opacity hover:opacity-90"
                              >
                                Réinitialiser
                              </button>
                              <button
                                type="button"
                                onClick={() => setRevokeTarget(key)}
                                className="rounded-lg border border-white/[0.14] px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap text-[#EDEEF0] transition-opacity hover:opacity-90"
                              >
                                Révoquer
                              </button>
                            </>
                          )}
                          {key.revokedAt && (
                            <button
                              type="button"
                              onClick={() => setPurgeTarget(key)}
                              className="rounded-lg border border-[#E5484D]/30 px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap text-[#FF9592] transition-opacity hover:opacity-90"
                            >
                              Supprimer
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:hidden">
            {keys.map((key) => (
              <div
                key={key.id}
                className="rounded-2xl border border-white/[0.09] bg-[#0C0D0F] p-4"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <span className="min-w-0 truncate text-[14px] font-medium text-[#EDEEF0]">
                    {key.name}
                  </span>
                  {key.revokedAt ? (
                    <Badge color="red" label="Révoquée" />
                  ) : (
                    <Badge color="green" label="Active" />
                  )}
                </div>

                <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-[13px]">
                  <div>
                    <dt className="text-[11px] tracking-[0.02em] text-[#70767D] uppercase">
                      Préfixe
                    </dt>
                    <dd className="truncate font-mono text-[#C5CACF]">
                      {key.prefix}…
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] tracking-[0.02em] text-[#70767D] uppercase">
                      Créée le
                    </dt>
                    <dd className="text-[#9BA1A8]">
                      {formatDateTimeShortFr(key.createdAt)}
                    </dd>
                  </div>
                  <div className="col-span-2 min-w-0">
                    <dt className="mb-1 text-[11px] tracking-[0.02em] text-[#70767D] uppercase">
                      Portée et permissions
                    </dt>
                    <dd className="flex min-w-0 flex-wrap items-center gap-2">
                      <ScopeBadge
                        domainScope={key.domainScope}
                        domains={key.domains}
                      />
                      <PermissionBadges apiKey={key} />
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[11px] tracking-[0.02em] text-[#70767D] uppercase">
                      Dernière utilisation
                    </dt>
                    <dd className="text-[#9BA1A8]">
                      {formatDateTimeShortFr(key.lastUsedAt)}
                    </dd>
                  </div>
                </dl>

                {!key.revokedAt && (
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setRotateTarget(key)}
                      className="w-full rounded-lg border border-white/[0.14] px-3 py-2 text-[13px] font-medium text-[#EDEEF0] transition-opacity hover:opacity-90"
                    >
                      Réinitialiser
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevokeTarget(key)}
                      className="w-full rounded-lg border border-white/[0.14] px-3 py-2 text-[13px] font-medium text-[#EDEEF0] transition-opacity hover:opacity-90"
                    >
                      Révoquer
                    </button>
                  </div>
                )}
                {key.revokedAt && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setPurgeTarget(key)}
                      className="w-full rounded-lg border border-[#E5484D]/30 px-3 py-2 text-[13px] font-medium text-[#FF9592] transition-opacity hover:opacity-90"
                    >
                      Supprimer
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={revokeTarget !== null}
        title="Révoquer cette clé ?"
        description={`La clé « ${revokeTarget?.name ?? ""} » ne pourra plus être utilisée : l’assistant qui la porte perdra l’accès à Zendou. Cette action est irréversible.`}
        confirmLabel="Révoquer"
        danger
        loading={revoking}
        onConfirm={handleRevoke}
        onCancel={() => setRevokeTarget(null)}
      />

      <ConfirmDialog
        open={rotateTarget !== null}
        title="Réinitialiser cette clé ?"
        description={`La clé « ${rotateTarget?.name ?? ""} » sera immédiatement remplacée par une nouvelle valeur : l’ancienne clé cesse de fonctionner à l’instant où vous confirmez. L’assistant sera coupé tant que sa configuration n’est pas mise à jour avec la nouvelle clé.`}
        confirmLabel="Réinitialiser"
        danger
        loading={rotating}
        onConfirm={handleRotate}
        onCancel={() => setRotateTarget(null)}
      />

      <ConfirmDialog
        open={purgeTarget !== null}
        title="Supprimer définitivement cette clé ?"
        description={`La clé « ${purgeTarget?.name ?? ""} » sera supprimée définitivement, y compris son historique d’utilisation. Cette action est irréversible.`}
        confirmLabel="Supprimer"
        danger
        loading={purging}
        onConfirm={handlePurge}
        onCancel={() => setPurgeTarget(null)}
      />
    </div>
  );
}
