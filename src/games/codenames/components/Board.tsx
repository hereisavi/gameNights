import type { Card, Role } from "../engine/types";
import { CardTile } from "./CardTile";

interface BoardProps {
  cards: Card[];
  role: Role;
  interactive: boolean;
  onReveal?: (id: number) => void;
}

export function Board({ cards, role, interactive, onReveal }: BoardProps) {
  return (
    <div
      className="grid grid-cols-5 gap-2 sm:gap-3"
      role="grid"
      aria-label="Codenames board"
    >
      {cards.map((card) => (
        <CardTile
          key={card.id}
          card={card}
          role={role}
          interactive={interactive}
          onReveal={onReveal}
        />
      ))}
    </div>
  );
}
