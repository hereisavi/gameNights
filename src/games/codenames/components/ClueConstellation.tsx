import type { ClueLogEntry } from "../engine/types";

interface ClueConstellationProps {
  log: ClueLogEntry[];
  wordById: Map<number, string>;
}

/** Elevated clue log + constellation of contacted words for 2p immersion. */
export function ClueConstellation({ log, wordById }: ClueConstellationProps) {
  const meaningful = log.filter(
    (e) => e.contactedIds.length > 0 || (e.word && e.word !== "·")
  );

  if (meaningful.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card px-4 py-3 text-[13px] text-muted-foreground">
        Clues you give will appear here — and link to the words you contact.
        That trail is how you learn each other’s minds.
      </div>
    );
  }

  return (
    <div className="border border-border bg-card px-4 py-5 md:px-6">
      <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
        Constellation
      </p>
      <ol className="flex flex-col gap-4">
        {meaningful.map((entry, i) => (
          <li key={`${entry.word}-${i}`} className="flex gap-4">
            <span
              className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-primary-foreground"
              style={{ background: "#1E4D7B" }}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg text-foreground">
                {entry.word === "·" ? (
                  <span className="text-muted-foreground">Silent chain</span>
                ) : (
                  <>
                    {entry.word}
                    <span className="ml-2 font-sans text-sm text-muted-foreground">
                      {entry.number}
                    </span>
                  </>
                )}
              </div>
              {entry.contactedIds.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {entry.contactedIds.map((id, j) => (
                    <span key={id} className="inline-flex items-center gap-1.5">
                      {j > 0 && (
                        <span className="text-muted-foreground" aria-hidden>
                          —
                        </span>
                      )}
                      <span className="border border-border bg-background px-2 py-0.5 text-[12px] tracking-wide text-foreground">
                        {wordById.get(id) ?? `?${id}`}
                      </span>
                    </span>
                  ))}
                </div>
              )}
              {entry.contactedIds.length === 0 && (
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Waiting for contacts…
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
