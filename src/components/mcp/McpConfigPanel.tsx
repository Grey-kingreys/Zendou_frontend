"use client";

import { useState } from "react";
import {
  claudeCodeCommand,
  claudeDesktopConfig,
  cursorConfig,
  graphicalFormFields,
} from "@/lib/mcp-config";
import CopyBlock from "./CopyBlock";

const TABS = [
  { id: "desktop", label: "Claude Desktop" },
  { id: "code", label: "Claude Code" },
  { id: "cursor", label: "Cursor" },
  { id: "form", label: "Formulaire graphique" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const NOTE = "text-[13px] leading-relaxed text-[#9BA1A8] text-pretty";

/**
 * Configuration du serveur MCP prête à copier, clé incluse, par client.
 * Les formats sont ceux de `mcp/README.md` (voir `lib/mcp-config.ts`).
 * Onglets défilables horizontalement en interne sur petit écran.
 */
export default function McpConfigPanel({ apiKey }: { apiKey: string }) {
  const [active, setActive] = useState<TabId>("desktop");

  return (
    <div className="min-w-0">
      <div
        role="tablist"
        aria-label="Client MCP"
        className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-white/[0.09] bg-[#0E1013] p-1"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`mcp-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={active === tab.id}
            aria-controls={`mcp-panel-${tab.id}`}
            onClick={() => setActive(tab.id)}
            className={`shrink-0 rounded-lg px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
              active === tab.id
                ? "bg-[#5B7CFA]/15 text-[#8AA4FF]"
                : "text-[#70767D] hover:text-[#C5CACF]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`mcp-panel-${active}`}
        aria-labelledby={`mcp-tab-${active}`}
        className="flex min-w-0 flex-col gap-3"
      >
        {active === "desktop" && (
          <>
            <p className={NOTE}>
              Dans le menu <strong>Claude</strong> de la barre de menus du
              système (et non dans les réglages de la fenêtre), choisissez{" "}
              <strong>Settings...</strong>, onglet <strong>Developer</strong>,
              puis le bouton <strong>Edit Config</strong>. Le fichier{" "}
              <code className="[overflow-wrap:anywhere]">
                claude_desktop_config.json
              </code>{" "}
              se trouve à :
            </p>
            <ul className={`${NOTE} list-disc pl-5`}>
              <li>
                Windows :{" "}
                <code className="[overflow-wrap:anywhere]">
                  %APPDATA%\Claude\claude_desktop_config.json
                </code>
              </li>
              <li>
                macOS :{" "}
                <code className="[overflow-wrap:anywhere]">
                  ~/Library/Application Support/Claude/claude_desktop_config.json
                </code>
              </li>
            </ul>
            <CopyBlock
              code={claudeDesktopConfig(apiKey)}
              label="claude_desktop_config.json"
            />
            <p className={NOTE}>
              Si le fichier contient déjà d&rsquo;autres serveurs, ajoutez
              seulement l&rsquo;entrée <code>zendou</code> dans{" "}
              <code>mcpServers</code>. Quittez complètement Claude Desktop,
              puis relancez-le.
            </p>
          </>
        )}

        {active === "code" && (
          <>
            <p className={NOTE}>
              Dans un terminal :
            </p>
            <CopyBlock code={claudeCodeCommand(apiKey)} label="Terminal" />
            <p className={NOTE}>
              Les options de Claude Code viennent avant le nom du serveur, et{" "}
              <code>--</code> sépare la commande du serveur.
            </p>
          </>
        )}

        {active === "cursor" && (
          <>
            <p className={NOTE}>
              Fichier <code>.cursor/mcp.json</code> (dans le projet) ou{" "}
              <code className="[overflow-wrap:anywhere]">~/.cursor/mcp.json</code>{" "}
              (global).
            </p>
            <p className="rounded-lg border border-[#F5A623]/30 bg-[#F5A623]/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-[#F5C177]">
              Ce fichier contient votre clé : préférez{" "}
              <code className="[overflow-wrap:anywhere]">~/.cursor/mcp.json</code>{" "}
              (global) et ne committez jamais{" "}
              <code className="[overflow-wrap:anywhere]">.cursor/mcp.json</code>.
            </p>
            <CopyBlock code={cursorConfig(apiKey)} label="mcp.json" />
          </>
        )}

        {active === "form" && (
          <>
            <p className={NOTE}>
              Si votre client propose un formulaire «&nbsp;Add MCP
              server&nbsp;» (Claude Code dans VS Code, autres clients),
              remplissez-le champ par champ :
            </p>
            <div className="flex min-w-0 flex-col gap-2.5">
              {graphicalFormFields(apiKey).map((field) => (
                <div key={field.label} className="min-w-0">
                  <p className="mb-1 text-[12px] font-medium text-[#C5CACF]">
                    {field.label}
                  </p>
                  <CopyBlock code={field.copyValue} />
                </div>
              ))}
            </div>
            <p className="rounded-lg border border-[#F5A623]/30 bg-[#F5A623]/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-[#F5C177]">
              Choisissez le scope <strong>Local</strong>, jamais{" "}
              <strong>Project</strong> : ce scope écrit un fichier{" "}
              <code>.mcp.json</code> dans le projet, avec votre clé en clair,
              qui risque d&rsquo;être committé. Après l&rsquo;ajout, ouvrez une
              nouvelle conversation pour que les outils soient chargés.
            </p>
            <p className={NOTE}>
              Sous Windows, si <code>npx</code> ne démarre pas, mettez{" "}
              <code>cmd</code> en commande et <code>/c</code>, <code>npx</code>,{" "}
              <code>-y</code>, <code>@zendou/mcp</code> en arguments.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
