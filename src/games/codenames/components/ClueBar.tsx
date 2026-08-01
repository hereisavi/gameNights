import { useState, type FormEvent } from "react";
import type { Clue } from "../engine/types";

interface ClueBarProps {
  disabled?: boolean;
  teamLabel: string;
  onSubmit: (clue: Clue) => void;
}

export function ClueBar({ disabled, teamLabel, onSubmit }: ClueBarProps) {
  const [word, setWord] = useState("");
  const [number, setNumber] = useState(1);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!word.trim() || disabled) return;
    onSubmit({ word: word.trim(), number });
    setWord("");
    setNumber(1);
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-end"
    >
      <div className="flex-1">
        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {teamLabel} clue
        </label>
        <input
          value={word}
          onChange={(e) => setWord(e.target.value)}
          disabled={disabled}
          placeholder="One word"
          className="w-full border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50"
          autoComplete="off"
          maxLength={24}
        />
      </div>
      <div className="w-full sm:w-28">
        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Number
        </label>
        <select
          value={number}
          onChange={(e) => setNumber(Number(e.target.value))}
          disabled={disabled}
          className="w-full border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <option key={n} value={n}>
              {n === 0 ? "0 (unlimited)" : n}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={disabled || !word.trim()}
        className="bg-primary px-5 py-2.5 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        Give clue
      </button>
    </form>
  );
}
