import type { Role, VariationId } from "../engine/types";
import { isCoopVariation } from "../engine/types";

interface RolePickerProps {
  code: string;
  variation: VariationId;
  onChoose: (role: Role) => void;
}

export function RolePicker({ code, variation, onChoose }: RolePickerProps) {
  const coop = isCoopVariation(variation);
  const sounding = variation === "sounding";

  return (
    <div className="mx-auto max-w-lg px-6 py-16">
      <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
        Room {code}
      </p>
      <h1 className="font-display text-4xl text-foreground md:text-5xl">
        How are you joining?
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        {coop
          ? sounding
            ? "The host screen holds the shared board. Open your seat on a phone — surveys stay private to the active surveyor."
            : "The host screen holds the shared board. Open your private key on a phone — never show it across the table."
          : "The host screen holds the shared board. Spymasters open the colour key on their phones — keep it off the table."}
      </p>

      <div className="mt-10 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => onChoose("display")}
          className="border border-border bg-card px-5 py-5 text-left transition-colors hover:border-primary"
        >
          <span className="block font-display text-2xl text-foreground">
            Host screen
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            Shared board for the table — common view for everyone.
          </span>
        </button>

        {coop ? (
          <>
            <button
              type="button"
              onClick={() => onChoose("player-a")}
              className="border border-border bg-card px-5 py-5 text-left transition-colors hover:border-primary"
            >
              <span className="block font-display text-2xl text-foreground">
                Player A
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {sounding
                  ? "Phone controller — surveys when it’s your turn to clue."
                  : "Phone controller — private key for agents your partner must find."}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onChoose("player-b")}
              className="border border-border bg-card px-5 py-5 text-left transition-colors hover:border-primary"
            >
              <span className="block font-display text-2xl text-foreground">
                Player B
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {sounding
                  ? "Phone controller — surveys when it’s your turn to clue."
                  : "Phone controller — a different private key from Player A."}
              </span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onChoose("spymaster")}
            className="border border-border bg-card px-5 py-5 text-left transition-colors hover:border-primary"
          >
            <span className="block font-display text-2xl text-foreground">
              Spymaster
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Phone controller — full colour key. Keep it private.
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
