/**
 * Configurations du serveur MCP `@zendou/mcp` prêtes à coller, clé incluse.
 * Elles reprennent EXACTEMENT les formats de `mcp/README.md` (section
 * « Configuration des clients »). Aucune URL d'API : la valeur par défaut du
 * paquet est la production.
 */

/** Clé factice des exemples de la documentation. */
export const PLACEHOLDER_KEY = "zd_live_VOTRE_CLE";

export function claudeDesktopConfig(key: string): string {
  return `{
  "mcpServers": {
    "zendou": {
      "command": "npx",
      "args": ["-y", "@zendou/mcp"],
      "env": { "ZENDOU_API_KEY": "${key}" }
    }
  }
}`;
}

export function claudeCodeCommand(key: string): string {
  return `claude mcp add --env ZENDOU_API_KEY=${key} --transport stdio zendou -- npx -y @zendou/mcp`;
}

/** Cursor : même format que le README, la clé est écrite en clair dans `env`. */
export function cursorConfig(key: string): string {
  return `{
  "mcpServers": {
    "zendou": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@zendou/mcp"],
      "env": { "ZENDOU_API_KEY": "${key}" }
    }
  }
}`;
}

/** Champs du formulaire graphique « Add MCP server », dans l'ordre du README. */
export function graphicalFormFields(
  key: string
): { label: string; value: string; copyValue: string }[] {
  return [
    { label: "Name", value: "zendou", copyValue: "zendou" },
    {
      label: "Transport",
      value: "Local command (stdio)",
      copyValue: "Local command (stdio)",
    },
    { label: "Command", value: "npx", copyValue: "npx" },
    {
      label: "Arguments (un par ligne)",
      value: "-y\n@zendou/mcp",
      copyValue: "-y\n@zendou/mcp",
    },
    {
      label: "Environment variables (une par ligne, sans guillemets)",
      value: `ZENDOU_API_KEY=${key}`,
      copyValue: `ZENDOU_API_KEY=${key}`,
    },
    { label: "Scope", value: "Local", copyValue: "Local" },
  ];
}
