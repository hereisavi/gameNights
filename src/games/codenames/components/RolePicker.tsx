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
            ? "One screen holds the shared board. Each player opens their private seat — surveys appear only on the active surveyor’s phone."
            : "One screen holds the shared board. Each player opens their private key on a phone — never show it to your partner."
          : "One screen holds the shared board. Spymasters open the key on their own phones — keep it away from the table."}
      </p>

      <div className="mt-10 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => onChoose("display")}
          className="border border-border bg-card px-5 py-5 text-left transition-colors hover:border-primary"
        >
          <span className="block font-display text-2xl text-foreground">
            Room display
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            Shared board for everyone. Tap a word to reveal it.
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
                  ? "Private seat — see surveys when it is your turn to clue."
                  : "Private key — green agents your partner must find. Phones only."}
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
                  ? "Private seat — see surveys when it is your turn to clue."
                  : "Private key — a different map from Player A. Phones only."}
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
              Full colour key for both teams. Phones only.
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
