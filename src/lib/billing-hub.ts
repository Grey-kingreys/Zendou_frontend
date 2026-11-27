import { api, ApiError } from "@/lib/api";
import type {
  HubMethod,
  HubMethodId,
  HubMethodsResponse,
  Order,
  PaginatedOrders,
} from "@/lib/types";

/** Appels aux routes Zendou du paiement par le hub (jamais le hub en direct). */
export const hubApi = {
  methods: () => api.get<HubMethodsResponse>("/v1/billing/hub/methods"),
  createOrder: (body: {
    packId: string;
    method: HubMethodId;
    payerIdentifier?: string;
  }) => api.post<Order>("/v1/billing/orders", body),
  getOrder: (id: string) =>
    api.get<Order>(`/v1/billing/orders/${encodeURIComponent(id)}`),
  listOrders: (page: number, limit: number) =>
    api.get<PaginatedOrders>(`/v1/billing/orders?page=${page}&limit=${limit}`),
  sendOtp: (id: string, code: string) =>
    api.post<Order>(`/v1/billing/orders/${encodeURIComponent(id)}/otp`, {
      code,
    }),
  retry: (id: string, payerIdentifier?: string) =>
    api.post<Order>(
      `/v1/billing/orders/${encodeURIComponent(id)}/retry`,
      payerIdentifier !== undefined ? { payerIdentifier } : {}
    ),
};

export const OTP_PATTERN = /^\d{4,6}$/;

/** Libellé, aide et validation du champ « identifiant du payeur » d'un moyen. */
export function payerFieldMeta(method: HubMethod): {
  label: string;
  help: string;
  placeholder: string;
  inputMode: "tel" | "numeric";
} | null {
  if (method.identifier === "NONE") return null;
  if (method.identifier === "PHONE") {
    return {
      label: `Numéro de téléphone ${method.label}`,
      help: "Format : +224 6XX XX XX XX",
      placeholder: "+224 6XX XX XX XX",
      inputMode: "tel",
    };
  }
  return {
    label: `Numéro de compte ${method.label}`,
    help: "Entre 6 et 20 chiffres.",
    placeholder: "Numéro de compte",
    inputMode: "numeric",
  };
}

/**
 * Normalise puis valide l'identifiant saisi. Renvoie `value` (à envoyer) ou
 * `error` (à afficher sous le champ). Le hub reste juge en dernier ressort.
 */
export function normalizePayerIdentifier(
  method: HubMethod,
  raw: string
): { value: string } | { error: string } {
  const compact = raw.replace(/[\s.-]/g, "");
  if (method.identifier === "PHONE") {
    const match = /^(?:\+?224)?(6\d{8})$/.exec(compact);
    if (!match) {
      return {
        error: "Saisissez un numéro guinéen valide, par exemple +224 6XX XX XX XX.",
      };
    }
    return { value: `+224${match[1]}` };
  }
  if (method.identifier === "ACCOUNT") {
    if (!/^\d{6,20}$/.test(compact)) {
      return { error: "Le numéro de compte doit comporter de 6 à 20 chiffres." };
    }
    return { value: compact };
  }
  return { value: "" };
}

export function hubErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return "Impossible de joindre le serveur.";
}

export function orderStatusMeta(order: Order): {
  label: string;
  color: "green" | "orange" | "red" | "gray" | "blue";
} {
  switch (order.status) {
    case "PAID":
      return { label: "Payée", color: "green" };
    case "FAILED":
      return { label: "Échouée", color: "red" };
    case "REFUNDED":
      return { label: "Remboursée", color: "gray" };
    case "PENDING":
      return { label: "En attente", color: "orange" };
  }
}
