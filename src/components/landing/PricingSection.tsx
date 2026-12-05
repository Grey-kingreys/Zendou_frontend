import Link from "next/link";

/** Grille prépayée : montant seul, sans nom de pack. Prix par email strictement décroissant. */
const PACKS = [
  { amount: "5 000", emails: "1 000", unit: "5" },
  { amount: "10 000", emails: "2 500", unit: "4" },
  { amount: "15 000", emails: "4 000", unit: "3,75" },
  { amount: "30 000", emails: "9 000", unit: "Environ 3,33" },
  { amount: "50 000", emails: "16 500", unit: "Environ 3,03" },
] as const;

export default function PricingSection() {
  return (
    <section
      id="tarifs"
      className="mx-auto max-w-[1160px] px-6 py-16 sm:px-8 sm:py-20 lg:py-[110px]"
    >
      <div className="mb-12 text-center sm:mb-14">
        <div className="mb-4 font-mono text-xs tracking-[0.08em] text-[#5B7CFA]">
          03 - TARIFS
        </div>
        <h2 className="mb-3 font-heading text-[32px] leading-[1.12] font-semibold tracking-[-0.03em] text-balance sm:text-[38px]">
          Payez pour ce que vous envoyez
        </h2>
        <p className="mx-auto max-w-[520px] text-base text-[#9BA1A8] text-pretty">
          Pas d&rsquo;abonnement : vous achetez des packs de crédits
          prépayés. 1 crédit = 1 email. Les packs se cumulent et
          n&rsquo;expirent jamais. Vous payez par Mobile Money ou par carte, et les crédits sont ajoutés à votre solde dès la confirmation du paiement.
        </p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Découverte */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-white/[0.08] bg-[#0C0D0F] p-[30px_26px]">
          <div className="mb-1.5 font-heading text-base font-semibold">
            Découverte
          </div>
          <div className="mb-[22px] text-[13.5px] text-[#70767D]">
            Pour tester en vrai
          </div>
          <div className="mb-1 flex min-h-[46px] items-baseline gap-1.5 font-heading text-[28px] font-semibold tracking-[-0.03em] whitespace-nowrap sm:text-[clamp(24px,2.3vw,34px)]">
            0 <span className="text-[15px] font-normal text-[#70767D]">GNF</span>
          </div>
          <div className="mb-[26px] font-mono text-[12.5px] text-[#70767D]">
            1 000 emails offerts
          </div>
          <div className="mb-7 flex flex-col gap-2.5 text-sm text-[#A8AEB4]">
            <span>Offerts après confirmation de votre email</span>
            <span>Sans carte bancaire</span>
          </div>
          <Link
            href="/inscription"
            className="mt-auto rounded-[9px] border border-white/[0.14] py-[11px] text-center text-[14.5px] font-medium"
          >
            Commencer
          </Link>
        </div>

        {PACKS.map((pack) => (
          <div
            key={pack.amount}
            className="flex min-w-0 flex-col rounded-2xl border border-white/[0.08] bg-[#0C0D0F] p-[30px_26px]"
          >
            <div className="mb-1 flex min-h-[46px] items-baseline gap-1.5 font-heading text-[28px] font-semibold tracking-[-0.03em] whitespace-nowrap sm:text-[clamp(24px,2.3vw,34px)]">
              {pack.amount}{" "}
              <span className="text-[15px] font-normal text-[#70767D]">
                GNF
              </span>
            </div>
            <div className="mb-[26px] font-mono text-[12.5px] text-[#8A9099]">
              {pack.emails} emails, sans expiration
            </div>
            <div className="mb-7 flex flex-col gap-2.5 text-sm text-[#A8AEB4]">
              <span>Pack prépayé, achat unique</span>
              <span>{pack.unit} GNF par email</span>
            </div>
            <Link
              href="/inscription"
              className="mt-auto rounded-[9px] border border-white/[0.14] py-[11px] text-center text-[14.5px] font-medium"
            >
              Acheter ce pack
            </Link>
          </div>
        ))}

        {/* Business : occupe la fin de ligne pour que 7 cartes ne laissent pas de trou */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-white/[0.08] bg-[#0C0D0F] p-[30px_26px] sm:col-span-2">
          <div className="mb-1.5 font-heading text-base font-semibold">
            Business
          </div>
          <div className="mb-[22px] text-[13.5px] text-[#70767D]">
            PME établie
          </div>
          <div className="mb-1 flex min-h-[46px] items-baseline gap-1.5 font-heading text-[28px] font-semibold tracking-[-0.03em] whitespace-nowrap sm:text-[clamp(24px,2.3vw,34px)]">
            Sur devis
          </div>
          <div className="mb-[26px] font-mono text-[12.5px] text-[#70767D]">
            100 000 emails et +
          </div>
          <div className="mb-7 flex flex-col gap-2.5 text-sm text-[#A8AEB4]">
            <span>Volume et tarif discutés avec vous</span>
            <span>Accompagnement direct</span>
          </div>
          <a
            href="mailto:contact@zendou.app"
            className="mt-auto rounded-[9px] border border-white/[0.14] py-[11px] text-center text-[14.5px] font-medium"
          >
            Nous écrire
          </a>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-dashed border-white/[0.13] bg-white/[0.015] p-6 sm:p-[24px_28px]">
        <div className="mb-1.5 font-heading text-base font-semibold">
          Les mêmes fonctions pour tous les packs
        </div>
        <p className="max-w-[760px] text-[14.5px] text-[#8A9099] text-pretty">
          API REST et relais SMTP, domaines vérifiés sans limite de nombre,
          liste de suppression automatique, journal des envois conservé 6
          mois, support en français. Seul le volume de crédits change.
        </p>
      </div>
    </section>
  );
}
