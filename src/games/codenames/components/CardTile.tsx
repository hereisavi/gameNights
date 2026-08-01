import type { CSSProperties } from "react";
import type { Card, CardType, Role } from "../engine/types";

/** Soft key fills (spymaster, unrevealed) — full tile, easy to read at a glance. */
const KEY_STYLES: Record<CardType, { bg: string; fg: string }> = {
  red: { bg: "#C47878", fg: "#FAFAF8" },
  blue: { bg: "#5A82A8", fg: "#FAFAF8" },
  bystander: { bg: "#D9D0BE", fg: "#1A1A18" },
  assassin: { bg: "#2C2C2A", fg: "#FAFAF8" },
};

/** Solid fills once a card is revealed on the table. */
const REVEALED_STYLES: Record<CardType, { bg: string; fg: string; pattern: string }> = {
  red: {
    bg: "#8B3A3A",
    fg: "#FAFAF8",
    pattern:
      "repeating-linear-gradient(45deg, transparent, transparent 5px, rgba(255,255,255,0.1) 5px, rgba(255,255,255,0.1) 10px)",
  },
  blue: {
    bg: "#1E4D7B",
    fg: "#FAFAF8",
    pattern:
      "repeating-linear-gradient(-45deg, transparent, transparent 5px, rgba(255,255,255,0.1) 5px, rgba(255,255,255,0.1) 10px)",
  },
  bystander: {
    bg: "#B8AE9A",
    fg: "#1A1A18",
    pattern: "none",
  },
  assassin: {
    bg: "#1A1A18",
    fg: "#FAFAF8",
    pattern:
      "radial-gradient(circle at 28% 28%, rgba(250,250,248,0.18) 0 2px, transparent 3px)",
  },
};

function TypeMark({ type }: { type: CardType }) {
  const label =
    type === "red" ? "●" : type === "blue" ? "■" : type === "assassin" ? "✕" : "○";
  return (
    <span className="text-[10px] opacity-90" aria-hidden>
      {label}
    </span>
  );
}

interface CardTileProps {
  card: Card;
  role: Role;
  interactive: boolean;
  onReveal?: (id: number) => void;
}

export function CardTile({ card, role, interactive, onReveal }: CardTileProps) {
  let style: CSSProperties;

  if (card.revealed) {
    const s = REVEALED_STYLES[card.type];
    style = {
      background: s.bg,
      color: s.fg,
      backgroundImage: s.pattern,
      borderColor: s.bg,
    };
  } else if (role === "spymaster") {
    const s = KEY_STYLES[card.type];
    style = {
      background: s.bg,
      color: s.fg,
      borderColor: s.bg,
    };
  } else {
    style = {
      background: "#FAFAF8",
      color: "#1A1A18",
      borderColor: "#D9D6CF",
    };
  }

  return (
    <button
      type="button"
      disabled={!interactive || card.revealed}
      onClick={() => onReveal?.(card.id)}
      className="relative flex aspect-[5/3] w-full flex-col items-center justify-center rounded-md border px-1.5 text-center transition-transform enabled:hover:-translate-y-0.5 enabled:hover:brightness-[1.03] enabled:active:scale-[0.98] disabled:cursor-default"
      style={style}
      aria-label={
        card.revealed
          ? `${card.word}, ${card.type}`
          : role === "spymaster"
            ? `${card.word}, ${card.type}`
            : card.word
      }
    >
      {(role === "spymaster" || card.revealed) && (
        <span className="absolute left-1.5 top-1.5">
          <TypeMark type={card.type} />
        </span>
      )}
      <span className="font-sans text-[11px] font-semibold uppercase leading-tight tracking-wide sm:text-sm md:text-base">
        {card.word}
      </span>
    </button>
  );
}
