import { docsNavItems } from "@/components/docs/nav-items";
import { SITE_URL } from "@/lib/site";

/**
 * `/llms.txt` : présentation de Zendou pour les assistants IA, au format du
 * standard llms.txt (titre `#`, citation `>`, sections `##` avec listes de
 * liens). Texte brut en Markdown, URL absolues bâties sur `NEXT_PUBLIC_SITE_URL`
 * (figée au build, comme le sitemap). Statique : aucune donnée par requête.
 *
 * Le proxy (`src/proxy.ts`) ne l'intercepte pas : son `matcher` ne couvre que
 * `/dashboard`, `/admin` et `/confirmez-votre-email`.
 */
export const dynamic = "force-static";

/** Résumé d'une ligne par page de doc, indexé par `href` de `docsNavItems`. */
const DOC_SUMMARIES: Record<(typeof docsNavItems)[number]["href"], string> = {
  "/docs":
    "Vérifier un domaine, créer une clé API et envoyer un premier email.",
  "/docs/envoyer-un-email":
    "POST /v1/emails : corps de la requête, champs, réponse et exemples.",
  "/docs/verifier-un-domaine":
    "Ajouter un domaine, publier les enregistrements DNS (DKIM, MAIL FROM, SPF, DMARC), le vérifier, y compris par l'API ou un assistant IA.",
  "/docs/cles-api":
    "Portée par domaine, permissions Envoi, Lecture et Gestion des domaines, clés pour assistants IA, rotation et révocation.",
  "/docs/relais-smtp":
    "Envoyer par SMTP avec des identifiants dédiés, pour les outils qui ne parlent pas HTTP.",
  "/docs/mcp":
    "Connecter claude.ai, Claude Desktop, Claude Code ou Cursor à Zendou (serveur en ligne ou paquet local), outils et sécurité.",
  "/docs/erreurs":
    "Tous les codes HTTP de l'API, la forme du corps d'erreur et les codes machine de POST /v1/emails.",
  "/docs/facturation":
    "Crédits prépayés, packs, recharge par Mobile Money ou carte, limite journalière.",
};

export function GET(): Response {
  const docLines = docsNavItems.map(
    (item) =>
      `- [${item.label}](${SITE_URL}${item.href}): ${DOC_SUMMARIES[item.href]}`
  );

  const body = `# Zendou

> Zendou est un service d'email transactionnel pour la Guinée et l'Afrique de l'Ouest : une API HTTP, un relais SMTP et un serveur MCP pour envoyer des emails depuis votre propre domaine, avec des crédits prépayés payables par Mobile Money ou par carte. Site : ${SITE_URL}. API : https://api.zendou.app/v1.

Zendou s'adresse aux développeurs et aux équipes qui envoient des emails de leur produit (confirmations, factures, notifications). La documentation est en français.

## Documentation

${docLines.join("\n")}

## Règles clés

- 1 crédit par email accepté, par l'API comme par le relais SMTP (le relais compte 1 crédit par destinataire accepté, Cc et Bcc compris).
- Un envoi en échec définitif de notre côté (statut FAILED) est recrédité automatiquement. Les envois REJECTED, BOUNCED (rebond) et COMPLAINED (plainte) restent facturés. Un email bloqué par la liste de suppression (statut suppressed) n'est jamais facturé.
- Les crédits sont prépayés et n'expirent pas.
- L'expéditeur (from) doit appartenir à un domaine vérifié du compte (enregistrements DNS DKIM publiés), sauf l'adresse de test du bac à sable, qui n'écrit qu'à l'adresse du compte. Cette adresse de test est affichée sur la page Clés API du tableau de bord.
- Authentification : en-tête Authorization: Bearer zd_live_... (clé API créée dans le tableau de bord).
- Chaque clé API a des permissions choisies à la création et immuables : Envoi (POST /v1/emails), Lecture (journal des envois, domaines, historique des crédits) et Gestion des domaines (ajouter et vérifier un domaine, jamais le supprimer, 10 ajouts par heure, clés valables pour tous les domaines uniquement). Une clé a au moins une permission.
- Une clé sans la permission requise reçoit une erreur 403 (code SEND_NOT_ALLOWED pour l'envoi).
- Le serveur MCP en ligne https://api.zendou.app/mcp (Streamable HTTP) s'utilise par OAuth (aucune clé à copier) ou avec une clé API dans l'en-tête Authorization: Bearer zd_live_.... Le paquet local @zendou/mcp (npx -y @zendou/mcp, variable ZENDOU_API_KEY) en est l'alternative pour les clients stdio. Les deux donnent à un assistant IA les outils send_email, get_balance, list_emails, get_email, list_domains, get_domain, get_credit_history, add_domain et verify_domain. Pour un assistant, préférez une clé en lecture seule, et ne donnez l'envoi que si chaque envoi est validé par un humain.

## Optionnel

- [Accueil](${SITE_URL}/): présentation du produit et des tarifs.
- [Politique anti-spam](${SITE_URL}/politique-anti-spam): ce qui est interdit à l'envoi.
- [Conditions générales d'utilisation](${SITE_URL}/cgu): conditions du service.
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
