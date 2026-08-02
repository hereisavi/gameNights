/**
 * How a GAMEDEN table gathers — shared across every shipped game.
 *
 * hosted  — one common screen holds the board; phones are private controllers
 * remote  — each person plays from their own place on their own device
 *
 * URL alias: mode=local is treated as hosted (legacy).
 */
export type TableMode = "hosted" | "remote";

export interface TableModeOption {
  id: TableMode;
  title: string;
  blurb: string;
}

export const TABLE_MODE_OPTIONS: TableModeOption[] = [
  {
    id: "hosted",
    title: "Shared board",
    blurb:
      "One host screen holds the common view. Phones stay private for keys, secrets, and quiet controls — like gathering around one table.",
  },
  {
    id: "remote",
    title: "Connected rooms",
    blurb:
      "Everyone joins from their own place. Clues and turns live on each device — no shared screen required.",
  },
];

export function parseTableMode(raw: string | null): TableMode | null {
  if (raw === "hosted" || raw === "local") return "hosted";
  if (raw === "remote") return "remote";
  return null;
}

/** Persist in URLs — prefer hosted; accept legacy local. */
export function tableModeParam(mode: TableMode): string {
  return mode;
}

export function tableModeLabel(mode: TableMode): string {
  return mode === "hosted" ? "Shared board" : "Connected rooms";
}

/**
 * Codenames engine still uses SessionMode "local" | "remote".
 * Map table mode ↔ engine mode.
 */
export function toEngineMode(mode: TableMode): "local" | "remote" {
  return mode === "hosted" ? "local" : "remote";
}

export function fromEngineMode(mode: "local" | "remote"): TableMode {
  return mode === "local" ? "hosted" : "remote";
}
