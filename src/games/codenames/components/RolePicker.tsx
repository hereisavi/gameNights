import type { Role } from "../engine/types";

interface RolePickerProps {
  code: string;
  onChoose: (role: Role) => void;
}

export function RolePicker({ code, onChoose }: RolePickerProps) {
  return (
    <div className="mx-auto max-w-lg px-6 py-16">
      <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
        Room {code}
      </p>
      <h1 className="font-display text-4xl text-foreground md:text-5xl">
        How are you joining?
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        One screen holds the shared board. Spymasters open the key on their own
        phones — keep it away from the table.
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
      </div>
    </div>
  );
}
