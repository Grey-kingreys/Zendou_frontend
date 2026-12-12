import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import PageHeader from "@/components/docs/PageHeader";
import CodeBlock from "@/components/docs/CodeBlock";
import Callout from "@/components/docs/Callout";
import DocsTable from "@/components/docs/DocsTable";

export const metadata: Metadata = {
  title: "Serveur MCP - Documentation Zendou",
  description:
    "Connecter claude.ai, Claude Desktop, Claude Code ou Cursor à Zendou avec le serveur MCP en ligne (OAuth ou clé API) ou le paquet local : envoyer un email, lire son solde, consulter le journal des envois et l'état des domaines.",
  alternates: { canonical: "/docs/mcp" },
};

const REMOTE_CLAUDE_CODE_OAUTH = `claude mcp add --transport http zendou https://api.zendou.app/mcp`;

const REMOTE_CLAUDE_CODE_KEY = `claude mcp add --transport http zendou https://api.zendou.app/mcp --header "Authorization: Bearer zd_live_VOTRE_CLE"`;

const REMOTE_CURSOR_JSON = `{
  "mcpServers": {
    "zendou": {
      "url": "https://api.zendou.app/mcp",
      "headers": { "Authorization": "Bearer zd_live_VOTRE_CLE" }
    }
  }
}`;

const CLAUDE_CODE_CLI = `claude mcp add --env ZENDOU_API_KEY=zd_live_VOTRE_CLE --transport stdio zendou -- npx -y @zendou/mcp`;

const CLAUDE_CODE_JSON = `{
  "mcpServers": {
    "zendou": {
      "command": "npx",
      "args": ["-y", "@zendou/mcp"],
      "env": { "ZENDOU_API_KEY": "\${ZENDOU_API_KEY}" }
    }
  }
}`;

const CLAUDE_DESKTOP_JSON = `{
  "mcpServers": {
    "zendou": {
      "command": "npx",
      "args": ["-y", "@zendou/mcp"],
      "env": { "ZENDOU_API_KEY": "zd_live_VOTRE_CLE" }
    }
  }
}`;

const CURSOR_JSON = `{
  "mcpServers": {
    "zendou": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@zendou/mcp"],
      "env": { "ZENDOU_API_KEY": "\${env:ZENDOU_API_KEY}" }
    }
  }
}`;

const READ_FORBIDDEN_EXAMPLE = `{
  "message": "Cette clé API n'a pas l'autorisation de lecture : créez une clé avec la lecture autorisée.",
  "error": "Forbidden",
  "statusCode": 403,
  "errors": [
    "Cette clé API n'a pas l'autorisation de lecture : créez une clé avec la lecture autorisée."
  ]
}`;

const OUT_OF_SCOPE_EXAMPLE = `{
  "message": "Cette clé API n'est autorisée que pour le domaine boutique-awa.gn.",
  "error": "Forbidden",
  "statusCode": 403,
  "code": "CREDENTIAL_DOMAIN_OUT_OF_SCOPE",
  "errors": [
    "Cette clé API n'est autorisée que pour le domaine boutique-awa.gn."
  ]
}`;

const TOOLS: { name: string; role: string; key: string }[] = [
  {
    name: "send_email",
    role: "Envoie un email (from, to, subject, html ou text, replyTo, headers).",
    key: "Clé avec envoi",
  },
  {
    name: "get_balance",
    role: "Lit le solde de crédits du compte.",
    key: "Toute clé active",
  },
  {
    name: "list_emails",
    role: "Liste le journal des envois, avec filtres (status, channel, from, to, q) et pagination.",
    key: "Clé avec lecture",
  },
  {
    name: "get_email",
    role: "Donne le détail et l'état de livraison d'un email.",
    key: "Clé avec lecture",
  },
  {
    name: "list_domains",
    role: "Liste les domaines du compte et leur statut.",
    key: "Clé avec lecture",
  },
  {
    name: "get_domain",
    role: "Donne le statut d'un domaine et les enregistrements DNS à créer.",
    key: "Clé avec lecture",
  },
  {
    name: "get_credit_history",
    role: "Liste l'historique des crédits (recharges, envois, remboursements), avec pagination (page, limit).",
    key: "Clé avec lecture",
  },
  {
    name: "add_domain",
    role: "Ajoute un domaine et rend les enregistrements DNS à copier chez votre hébergeur.",
    key: "Clé avec gestion des domaines",
  },
  {
    name: "verify_domain",
    role: "Lance la vérification DNS d'un domaine déjà ajouté.",
    key: "Clé avec gestion des domaines",
  },
];

const ERRORS: { status: string; cause: string; fix: string }[] = [
  {
    status: "401",
    cause: "Clé absente, inconnue ou révoquée.",
    fix: "Vérifiez ZENDOU_API_KEY dans la configuration du client MCP, puis redémarrez le client. Si la clé a été révoquée, créez-en une nouvelle.",
  },
  {
    status: "403 (envoi)",
    cause:
      "send_email appelé avec une clé créée sans la permission d'envoi (code SEND_NOT_ALLOWED). Message : « Cette clé API n'a pas l'autorisation d'envoyer : créez une clé avec l'envoi autorisé. » Aucun email n'est créé et aucun crédit n'est débité.",
    fix: "L'envoi ne peut pas être ajouté après coup : si vous validez chaque envoi, créez une nouvelle clé depuis la page Assistants IA (MCP) en cochant « Envoi », puis remplacez la clé de la configuration.",
  },
  {
    status: "403 (lecture)",
    cause:
      "Outil de lecture appelé avec une clé créée sans la lecture. Message : « Cette clé API n'a pas l'autorisation de lecture : créez une clé avec la lecture autorisée. »",
    fix: "La lecture ne peut pas être ajoutée après coup : créez une nouvelle clé en cochant « Autoriser la lecture », puis remplacez la clé de la configuration.",
  },
  {
    status: "403 (domaines)",
    cause:
      "add_domain ou verify_domain appelé avec une clé créée sans la gestion des domaines.",
    fix: "Cette permission ne peut pas être ajoutée après coup : créez une nouvelle clé valable pour tous les domaines en cochant « Gestion des domaines ».",
  },
  {
    status: "403 (hors portée)",
    cause:
      "Envoi depuis un domaine que la clé n'est pas autorisée à utiliser (code CREDENTIAL_DOMAIN_OUT_OF_SCOPE).",
    fix: "Utilisez une adresse d'un domaine de la portée de la clé, ou créez une clé couvrant ce domaine. En lecture, un domaine ou un email hors portée répond comme s'il n'existait pas (404).",
  },
  {
    status: "402",
    cause: "Solde de crédits insuffisant pour envoyer un email.",
    fix: "Rechargez vos crédits depuis le tableau de bord. La lecture du solde reste possible.",
  },
];

function ConfigBlock({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mb-8">
      <h3 className="mb-3 font-heading text-base font-semibold text-[#EDEEF0]">
        {title}
      </h3>
      <div className="mb-3 text-[15px] leading-[1.7] text-[#9BA1A8]">
        {intro}
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

export default function McpPage() {
  return (
    <div className="mx-auto max-w-[780px]">
      <PageHeader
        eyebrow="INTÉGRATIONS"
        title="Serveur MCP"
        description="Le serveur MCP de Zendou permet à votre assistant IA (claude.ai, Claude Desktop, Claude Code, Cursor, tout client MCP) d'envoyer un email, de consulter votre solde, de relire le journal des envois et de vérifier l'état de vos domaines."
      />

      <h2 className="mb-4 font-heading text-xl font-semibold text-[#EDEEF0]">
        Serveur en ligne (recommandé)
      </h2>
      <p className="mb-4 text-[15px] leading-[1.7] text-[#9BA1A8]">
        L&rsquo;API Zendou sert un serveur MCP distant à l&rsquo;adresse{" "}
        <code className="[overflow-wrap:anywhere]">https://api.zendou.app/mcp</code>{" "}
        (transport Streamable HTTP, sans état). Il expose les mêmes neuf
        outils et les mêmes instructions que le paquet local. Rien à
        installer : vous ajoutez l&rsquo;URL dans votre client.
      </p>
      <h3 className="mb-3 font-heading text-base font-semibold text-[#EDEEF0]">
        Deux façons de s&rsquo;authentifier
      </h3>
      <ul className="mb-6 flex flex-col gap-3">
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>OAuth (aucune clé à copier).</strong> Le client découvre
            le serveur d&rsquo;autorisation, s&rsquo;enregistre, puis ouvre
            votre navigateur sur la page Zendou{" "}
            <code className="[overflow-wrap:anywhere]">/dashboard/autoriser-connexion</code>.
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>Clé API dans l&rsquo;en-tête.</strong>{" "}
            <code className="[overflow-wrap:anywhere]">Authorization: Bearer zd_live_...</code>{" "}
            pour les clients qui acceptent des en-têtes.
          </span>
        </li>
      </ul>

      <h3 className="mb-3 font-heading text-base font-semibold text-[#EDEEF0]">
        Configurations
      </h3>
      <p className="mb-6 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Remplacez <code className="[overflow-wrap:anywhere]">zd_live_VOTRE_CLE</code> par votre clé
        lorsque vous utilisez l&rsquo;en-tête.
      </p>

      <ConfigBlock
        title="claude.ai (web) et Claude Desktop"
        intro={
          <>
            Dans <strong>Paramètres</strong>, puis <strong>Connecteurs</strong>,
            choisissez «&nbsp;Ajouter un connecteur personnalisé&nbsp;»,
            saisissez le nom <code>Zendou</code> et l&rsquo;URL ci-dessous, puis
            cliquez sur «&nbsp;Connecter&nbsp;». La connexion se fait par
            OAuth : aucune clé à coller.
          </>
        }
      >
        <CodeBlock code="https://api.zendou.app/mcp" label="URL du connecteur" />
      </ConfigBlock>

      <ConfigBlock
        title="Claude Code"
        intro={
          <>
            Avec OAuth, ajoutez le serveur, puis, dans une session, tapez{" "}
            <code>/mcp</code>, choisissez <code>zendou</code> et{" "}
            <strong>Authenticate</strong>&nbsp;:
          </>
        }
      >
        <CodeBlock code={REMOTE_CLAUDE_CODE_OAUTH} label="Terminal" />
        <p className="text-[15px] leading-[1.7] text-[#9BA1A8]">
          Avec une clé API dans l&rsquo;en-tête&nbsp;:
        </p>
        <CodeBlock code={REMOTE_CLAUDE_CODE_KEY} label="Terminal" />
      </ConfigBlock>

      <ConfigBlock
        title="Cursor"
        intro={
          <>
            Avec une clé API, dans <code>.cursor/mcp.json</code> (projet) ou{" "}
            <code>~/.cursor/mcp.json</code> (global)&nbsp;:
          </>
        }
      >
        <CodeBlock code={REMOTE_CURSOR_JSON} label=".cursor/mcp.json" />
      </ConfigBlock>

      <h3 className="mb-3 font-heading text-base font-semibold text-[#EDEEF0]">
        La page d&rsquo;autorisation
      </h3>
      <p className="mb-3 text-[15px] leading-[1.7] text-[#9BA1A8]">
        En OAuth, la page{" "}
        <code className="[overflow-wrap:anywhere]">/dashboard/autoriser-connexion</code>{" "}
        exige que vous soyez connecté avec un compte confirmé. Elle affiche le
        nom de l&rsquo;application, l&rsquo;hôte de retour et, si
        l&rsquo;application n&rsquo;est pas vérifiée, un avertissement. Vous y
        cochez les permissions accordées : <strong>Lecture</strong>,{" "}
        <strong>Gestion des domaines</strong> et <strong>Envoi</strong>.
        «&nbsp;Envoi&nbsp;» n&rsquo;est jamais pré-coché.
      </p>
      <p className="mb-4 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Autoriser crée une clé API à usage MCP, nommée «&nbsp;nom de
        l&rsquo;application (connexion OAuth)&nbsp;». Chaque nouvelle
        autorisation crée une nouvelle clé.
      </p>
      <div className="mb-10">
        <Callout variant="info" title="Couper l'accès">
          La clé est visible et révocable dans la page{" "}
          <strong>Assistants IA (MCP)</strong> du tableau de bord. La révoquer
          coupe la connexion.
        </Callout>
      </div>

      <h2 className="mb-4 font-heading text-xl font-semibold text-[#EDEEF0]">
        Paquet local (stdio)
      </h2>
      <p className="mb-4 text-[15px] leading-[1.7] text-[#9BA1A8]">
        MCP (Model Context Protocol) est un protocole qui permet à un
        assistant IA d&rsquo;utiliser des outils externes. Le paquet{" "}
        <code>@zendou/mcp</code> reste valable pour les clients stdio, ou pour
        ne rien faire transiter par un connecteur : il tourne{" "}
        <strong>sur votre machine</strong>, avec votre clé API.
        Il ne fait que traduire les demandes de l&rsquo;assistant en appels à
        l&rsquo;API publique de Zendou : toutes les règles (domaine vérifié,
        portée de la clé, crédits) restent appliquées par le serveur Zendou.
      </p>
      <p className="mb-10 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Il nécessite Node.js 18 ou plus. Le client MCP le lance lui-même avec{" "}
        <code>npx</code> : il n&rsquo;y a rien à installer à la main.
      </p>

      <h2 className="mb-4 font-heading text-xl font-semibold text-[#EDEEF0]">
        Créer la clé depuis le tableau de bord
      </h2>
      <ol className="mb-4 flex flex-col gap-3">
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#8AA4FF]">1.</span>
          <span>
            Dans le tableau de bord, ouvrez la page{" "}
            <strong>Assistants IA (MCP)</strong> (
            <Link
              href="/dashboard/assistants-ia"
              className="text-[#8AA4FF] underline underline-offset-2"
            >
              /dashboard/assistants-ia
            </Link>
            ) puis <strong>Nouvelle clé</strong>.
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#8AA4FF]">2.</span>
          <span>
            Choisissez un nom, la portée et les permissions (voir
            ci-dessous).
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#8AA4FF]">3.</span>
          <span>
            La page affiche la clé (une seule fois) et la{" "}
            <strong>configuration prête à copier</strong> pour Claude Desktop,
            Claude Code, Cursor ou un formulaire graphique, clé incluse. Les
            sections suivantes décrivent ces mêmes formats.
          </span>
        </li>
      </ol>
      <p className="mb-4 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Les permissions se choisissent à la création et ne peuvent pas être
        ajoutées ensuite : si une case manque, créez une nouvelle clé. Voir{" "}
        <Link
          href="/docs/cles-api"
          className="text-[#8AA4FF] underline underline-offset-2"
        >
          Clés API
        </Link>{" "}
        pour le détail.
      </p>
      <h3 className="mb-3 font-heading text-base font-semibold text-[#EDEEF0]">
        Permissions recommandées
      </h3>
      <ul className="mb-6 flex flex-col gap-3">
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>Lecture seule pour commencer.</strong> L&rsquo;assistant lit
            votre solde, le journal des envois, vos domaines et
            l&rsquo;historique des crédits. C&rsquo;est la case cochée par
            défaut sur la page Assistants IA.
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>Envoi seulement si vous validez chaque envoi.</strong>{" "}
            Décochée par défaut sur cette page.
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>Gestion des domaines</strong> si l&rsquo;assistant doit
            ajouter et vérifier des domaines (clé valable pour tous les
            domaines uniquement).
          </span>
        </li>
      </ul>
      <div className="mb-10">
        <Callout variant="warning" title="Injection d'instructions">
          Un assistant lit des contenus que vous ne maîtrisez pas : un email,
          une page web, un fichier. Ce contenu peut contenir des instructions
          cachées qui tentent de lui faire envoyer un email ou ajouter un
          domaine. Si vous cochez «&nbsp;Envoi&nbsp;», validez toujours le
          destinataire et le contenu avant chaque envoi. Seule la permission
          de la clé est une garantie : sans «&nbsp;Envoi&nbsp;», l&rsquo;API
          répond <code>403</code> («&nbsp;envoi non autorisé&nbsp;») quoi que
          l&rsquo;assistant tente.
        </Callout>
      </div>

      <h2 className="mb-4 font-heading text-xl font-semibold text-[#EDEEF0]">
        Configuration des clients
      </h2>
      <p className="mb-2 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Remplacez <code className="[overflow-wrap:anywhere]">zd_live_VOTRE_CLE</code> par votre clé. Une variable
        facultative, <code className="[overflow-wrap:anywhere]">ZENDOU_API_URL</code>, permet de changer
        l&rsquo;adresse de l&rsquo;API ; par défaut, le serveur utilise{" "}
        <code className="[overflow-wrap:anywhere]">https://api.zendou.app</code>. Ne la renseignez que pour
        l&rsquo;API Zendou (voir la section Sécurité).
      </p>
      <p className="mb-6 text-[13px] leading-relaxed text-[#70767D]">
        Formats vérifiés le 23/10/2026 aux documentations officielles.
      </p>

      <ConfigBlock
        title="Claude Desktop"
        intro={
          <>
            Dans le menu <strong>Claude</strong> de la barre de menus du
            système (et non dans les réglages de la fenêtre), choisissez{" "}
            <strong>Settings...</strong>, onglet <strong>Developer</strong>,
            puis le bouton <strong>Edit Config</strong>. Le fichier{" "}
            <code className="[overflow-wrap:anywhere]">claude_desktop_config.json</code> se trouve à&nbsp;:
            <ul className="mt-2 mb-2 list-disc pl-5">
              <li>
                macOS&nbsp;:{" "}
                <code className="[overflow-wrap:anywhere]">
                  ~/Library/Application Support/Claude/claude_desktop_config.json
                </code>
              </li>
              <li>
                Windows&nbsp;:{" "}
                <code className="[overflow-wrap:anywhere]">%APPDATA%\Claude\claude_desktop_config.json</code>
              </li>
            </ul>
            Ajoutez&nbsp;:
          </>
        }
      >
        <CodeBlock
          code={CLAUDE_DESKTOP_JSON}
          label="claude_desktop_config.json"
        />
        <p className="text-[15px] leading-[1.7] text-[#9BA1A8]">
          Quittez complètement Claude Desktop, puis relancez-le. En cas de
          souci, consultez les journaux <code>mcp*.log</code> dans{" "}
          <code className="[overflow-wrap:anywhere]">~/Library/Logs/Claude</code> (macOS) ou{" "}
          <code className="[overflow-wrap:anywhere]">%APPDATA%\Claude\logs</code> (Windows).
        </p>
      </ConfigBlock>

      <ConfigBlock
        title="Claude Code"
        intro={<>Avec la ligne de commande&nbsp;:</>}
      >
        <CodeBlock code={CLAUDE_CODE_CLI} label="Terminal" />
        <p className="text-[15px] leading-[1.7] text-[#9BA1A8]">
          Les options de Claude Code viennent avant le nom du serveur, et{" "}
          <code>--</code> sépare la commande du serveur. Si une autre option
          suit <code>--env</code>, elle la sépare du nom.
        </p>
        <p className="text-[15px] leading-[1.7] text-[#9BA1A8]">
          Pour partager la configuration d&rsquo;un projet, un fichier{" "}
          <code>.mcp.json</code> à la racine, au même format{" "}
          <code>mcpServers</code> (une entrée sans <code>type</code> est lue
          comme stdio). Il accepte <code>{"${VAR}"}</code> et{" "}
          <code>{"${VAR:-defaut}"}</code> dans <code>command</code>,{" "}
          <code>args</code> et <code>env</code> : la clé y est lue dans votre
          environnement, ne la committez pas.
        </p>
        <CodeBlock code={CLAUDE_CODE_JSON} label=".mcp.json" />
      </ConfigBlock>

      <ConfigBlock
        title="Cursor"
        intro={
          <>
            Fichier <code>.cursor/mcp.json</code> (dans le projet) ou{" "}
            <code>~/.cursor/mcp.json</code> (global), avec l&rsquo;interpolation{" "}
            <code>{"${env:NOM}"}</code>&nbsp;:
          </>
        }
      >
        <CodeBlock code={CURSOR_JSON} label=".cursor/mcp.json" />
      </ConfigBlock>

      <ConfigBlock
        title="Formulaire graphique (Claude Code dans VS Code, autres clients)"
        intro={
          <>
            Si votre client propose un formulaire «&nbsp;Add MCP server&nbsp;»,
            remplissez-le ainsi&nbsp;:
          </>
        }
      >
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-[1.7] text-[#9BA1A8]">
          <li>
            <strong className="text-[#EDEEF0]">Name</strong> : <code>zendou</code>
          </li>
          <li>
            <strong className="text-[#EDEEF0]">Transport</strong> : Local command (stdio)
          </li>
          <li>
            <strong className="text-[#EDEEF0]">Command</strong> : <code>npx</code>
          </li>
          <li>
            <strong className="text-[#EDEEF0]">Arguments</strong> (un par ligne) :{" "}
            <code>-y</code> puis <code>@zendou/mcp</code>
          </li>
          <li>
            <strong className="text-[#EDEEF0]">Environment variables</strong> (une par
            ligne, sans guillemets) : <code>ZENDOU_API_KEY=zd_live_VOTRE_CLE</code>
          </li>
          <li>
            <strong className="text-[#EDEEF0]">Scope</strong> : Local ou User
          </li>
        </ul>
        <p className="text-[15px] leading-[1.7] text-[#9BA1A8]">
          Évitez le scope «&nbsp;Project&nbsp;» : il écrit un fichier{" "}
          <code>.mcp.json</code> dans le projet, avec votre clé en clair, qui
          risque d&rsquo;être committé. Après l&rsquo;ajout, ouvrez une nouvelle
          conversation pour que les outils soient chargés. Sous Windows, si{" "}
          <code>npx</code> ne démarre pas, mettez <code>cmd</code> en commande et{" "}
          <code>/c</code>, <code>npx</code>, <code>-y</code>,{" "}
          <code>@zendou/mcp</code> en arguments.
        </p>
      </ConfigBlock>

      <h2 className="mb-4 font-heading text-xl font-semibold text-[#EDEEF0]">
        Les neuf outils (version 0.2.0)
      </h2>
      <div className="mb-4">
        <DocsTable minWidth={520}>
          <thead>
            <tr className="border-b border-white/[0.07] text-[12px] tracking-[0.02em] text-[#70767D] uppercase">
              <th className="px-5 py-3 font-medium">Outil</th>
              <th className="px-5 py-3 font-medium">Ce qu&rsquo;il permet</th>
              <th className="px-5 py-3 font-medium">Clé requise</th>
            </tr>
          </thead>
          <tbody>
            {TOOLS.map((tool) => (
              <tr key={tool.name} className="border-b border-white/[0.05]">
                <td className="px-5 py-3 font-mono text-[13px] text-[#EDEEF0]">
                  {tool.name}
                </td>
                <td className="px-5 py-3 text-[#9BA1A8]">{tool.role}</td>
                <td className="px-5 py-3 whitespace-nowrap text-[#9BA1A8]">
                  {tool.key}
                </td>
              </tr>
            ))}
          </tbody>
        </DocsTable>
      </div>
      <p className="mb-10 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Règles de <code>send_email</code> : un seul destinataire ;{" "}
        <code>Nom &lt;adresse&gt;</code> accepté (nom de 128 caractères au
        plus) ; domaine expéditeur vérifié ; <code>html</code> ou{" "}
        <code>text</code> requis ; <code>headers</code> limités à 20, parmi{" "}
        <code>List-Unsubscribe</code>, <code>List-Unsubscribe-Post</code> et{" "}
        <code>X-*</code> (hors <code>X-SES-*</code>), en ASCII imprimable.
      </p>

      <h3 className="mb-3 font-heading text-base font-semibold text-[#EDEEF0]">
        Enregistrements DNS prêts à copier
      </h3>
      <p className="mb-4 text-[15px] leading-[1.7] text-[#9BA1A8]">
        <code>add_domain</code> et <code>get_domain</code> présentent chaque
        enregistrement séparément, pour copier chaque valeur d&rsquo;un clic :
        son numéro, son type et sa priorité en texte, puis le nom dans son
        propre bloc, puis la valeur dans son propre bloc. Les DKIM (requis)
        viennent d&rsquo;abord, puis le MX, le SPF et le DMARC (recommandés),
        avec leur rôle et leur note. Le nom est donné relatif à votre zone DNS
        (<code>bounce.demo</code> pour <code>bounce.demo.kingreys.fr</code>,
        ou <code>@</code> pour la racine de la zone), et le nom complet est
        rappelé en texte.
      </p>
      <p className="mb-4 text-[15px] leading-[1.7] text-[#9BA1A8]">
        La zone est déduite de la liste publique des suffixes. Si votre zone
        DNS est le domaine lui-même, utilisez le nom complet. Exemple pour le
        MX du domaine <code>demo.kingreys.fr</code> :
      </p>
      <p className="mb-2 text-[15px] leading-[1.7] text-[#C5CACF]">
        Enregistrement 4 : MX, priorité 10
      </p>
      <div className="mb-3">
        <CodeBlock code="bounce.demo" label="Nom (nom complet : bounce.demo.kingreys.fr)" />
      </div>
      <div className="mb-3">
        <CodeBlock code="feedback-smtp.eu-west-1.amazonses.com" label="Valeur" />
      </div>
      <p className="mb-4 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Rôle : MX, suivi de sa note.
      </p>
      <div className="mb-10">
        <Callout variant="info" title="Chez Cloudflare">
          Mettez les CNAME en mode «&nbsp;DNS only&nbsp;» (nuage gris) : un
          CNAME proxifié (nuage orange) empêche la vérification.
        </Callout>
      </div>

      <h2 className="mb-4 font-heading text-xl font-semibold text-[#EDEEF0]">
        Sécurité
      </h2>
      <ul className="mb-6 flex flex-col gap-3">
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>La clé reste sur votre machine.</strong> Elle est lue dans
            l&rsquo;environnement du processus et envoyée uniquement à
            l&rsquo;API Zendou.
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>
              <code className="[overflow-wrap:anywhere]">ZENDOU_API_URL</code> reçoit votre clé.
            </strong>{" "}
            Ne la renseignez que pour l&rsquo;API Zendou, en{" "}
            <code>https://</code> seulement : le paquet refuse{" "}
            <code>http://</code>, sauf pour <code>localhost</code> et{" "}
            <code>127.0.0.1</code>. Une adresse tierce lirait votre clé.
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>La lecture est facultative.</strong> Elle se décide clé
            par clé, décochée par défaut. Une clé avec lecture qui fuit expose
            les destinataires et les sujets des emails de sa portée : ne
            l&rsquo;activez que si vous en avez besoin, et préférez une clé
            dédiée à l&rsquo;assistant.
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>Portée par domaine.</strong> Une clé limitée à certains
            domaines ne peut envoyer, ni lire, que pour ces domaines ; le reste
            répond comme s&rsquo;il n&rsquo;existait pas.
          </span>
        </li>
        <li className="flex gap-3 text-[14px] leading-relaxed text-[#C5CACF]">
          <span className="text-[#35D07F]">✓</span>
          <span>
            <strong>Aucune suppression.</strong> Aucun outil ne supprime un
            domaine, une clé ou un identifiant SMTP, et le serveur ne peut
            pas recharger de crédits. Il n&rsquo;écrit que l&rsquo;envoi
            d&rsquo;un email et, avec la permission «&nbsp;Gestion des
            domaines&nbsp;», l&rsquo;ajout d&rsquo;un domaine et sa
            vérification (10 ajouts par heure au plus).
          </span>
        </li>
      </ul>
      <div className="mb-10">
        <Callout variant="warning" title="Ne committez jamais une clé">
          En cas de doute, révoquez-la depuis le tableau de bord.
        </Callout>
      </div>

      <h2 className="mb-4 font-heading text-xl font-semibold text-[#EDEEF0]">
        Erreurs fréquentes
      </h2>
      <div className="mb-4">
        <DocsTable minWidth={560}>
          <thead>
            <tr className="border-b border-white/[0.07] text-[12px] tracking-[0.02em] text-[#70767D] uppercase">
              <th className="px-5 py-3 font-medium">Statut</th>
              <th className="px-5 py-3 font-medium">Cause</th>
              <th className="px-5 py-3 font-medium">Que faire</th>
            </tr>
          </thead>
          <tbody>
            {ERRORS.map((row) => (
              <tr
                key={row.status}
                className="border-b border-white/[0.05] align-top"
              >
                <td className="px-5 py-3 font-mono text-[13px] whitespace-nowrap text-[#EDEEF0]">
                  {row.status}
                </td>
                <td className="px-5 py-3 text-[#9BA1A8]">{row.cause}</td>
                <td className="px-5 py-3 text-[#9BA1A8]">{row.fix}</td>
              </tr>
            ))}
          </tbody>
        </DocsTable>
      </div>
      <p className="mb-3 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Le <code>403</code> d&rsquo;une clé sans lecture renvoie&nbsp;:
      </p>
      <div className="mb-6">
        <CodeBlock code={READ_FORBIDDEN_EXAMPLE} />
      </div>
      <p className="mb-3 text-[15px] leading-[1.7] text-[#9BA1A8]">
        Le <code>403</code> d&rsquo;un envoi hors de la portée de la clé
        renvoie&nbsp;:
      </p>
      <div className="mb-4">
        <CodeBlock code={OUT_OF_SCOPE_EXAMPLE} />
      </div>

      <p className="mt-10 text-[13px] leading-relaxed text-[#70767D]">
        Voir aussi{" "}
        <Link href="/docs/cles-api" className="text-[#8AA4FF]">
          Clés API
        </Link>{" "}
        et{" "}
        <Link href="/docs/erreurs" className="text-[#8AA4FF]">
          Erreurs
        </Link>
        .
      </p>
    </div>
  );
}
