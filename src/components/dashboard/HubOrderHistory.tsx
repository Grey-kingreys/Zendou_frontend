"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Badge from "@/components/dashboard/Badge";
import { hubApi, hubErrorMessage, orderStatusMeta } from "@/lib/billing-hub";
import {
  formatDateTimeShortFr,
  formatGnf,
  formatNumberFr,
} from "@/lib/format";
import { packIdLabelFr } from "@/lib/status";
import type { HubMethod, PaginatedOrders } from "@/lib/types";

const ORDERS_LIMIT = 10;

/** Historique paginé des commandes payées par le hub. */
export default function HubOrderHistory({ methods }: { methods: HubMethod[] }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaginatedOrders | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    hubApi
      .listOrders(page, ORDERS_LIMIT)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(hubErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [page]);

  const methodLabel = (id: string) =>
    methods.find((m) => m.id === id)?.label ?? id;

  return (
    <section className="mb-8">
      <h2 className="mb-4 font-heading text-lg font-semibold text-[#EDEEF0]">
        Paiements en ligne
      </h2>

      {error && (
        <p className="mb-4 rounded-lg border border-[#E5484D]/30 bg-[#E5484D]/10 px-3.5 py-2.5 text-[13.5px] text-[#FF9592]">
          {error}
        </p>
      )}
      {data === null && !error && (
        <p className="text-sm text-[#9BA1A8]">Chargement...</p>
      )}
      {data && data.items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/[0.13] bg-white/[0.015] px-8 py-16 text-center">
          <h3 className="font-heading text-lg font-semibold text-[#EDEEF0]">
            Aucun paiement en ligne pour l&rsquo;instant.
          </h3>
        </div>
      )}
      {data && data.items.length > 0 && (
        <>
          <ul className="flex flex-col gap-3">
            {data.items.map((order) => {
              const meta = orderStatusMeta(order);
              return (
                <li
                  key={order.id}
                  className="rounded-2xl border border-white/[0.09] bg-[#0C0D0F] p-4"
                >
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <span className="font-mono text-[14px] text-[#EDEEF0]">
                      {formatNumberFr(order.credits)} crédits
                    </span>
                    <Badge color={meta.color} label={meta.label} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] text-[#9BA1A8]">
                    <span>
                      {packIdLabelFr(order.packId)} · {formatGnf(order.amountGnf)} ·{" "}
                      {methodLabel(order.method)}
                    </span>
                    <span>{formatDateTimeShortFr(order.createdAt)}</span>
                  </div>
                  <Link
                    href={`/dashboard/facturation/paiement/${encodeURIComponent(order.id)}`}
                    className="mt-2 inline-block text-[12.5px] text-[#8AA4FF] hover:underline"
                  >
                    Voir le détail
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#9BA1A8]">
            <span>{data.total} paiement(s) au total</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={data.page <= 1}
                className="rounded-lg border border-white/[0.14] px-3 py-1.5 text-[12.5px] font-medium text-[#EDEEF0] transition-opacity disabled:opacity-40"
              >
                Précédent
              </button>
              <span>
                Page {data.page} sur {Math.max(1, data.totalPages)}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={data.page >= data.totalPages}
                className="rounded-lg border border-white/[0.14] px-3 py-1.5 text-[12.5px] font-medium text-[#EDEEF0] transition-opacity disabled:opacity-40"
              >
                Suivant
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
