"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { randomWords } from "@/lib/words";

type Mode = { kind: "time"; value: number } | { kind: "words"; value: number };
type Sample = { t: number; wpm: number; raw: number; errors: number };

const MODES: Mode[] = [
  { kind: "time", value: 15 },
  { kind: "time", value: 30 },
  { kind: "time", value: 60 },
  { kind: "words", value: 25 },
  { kind: "words", value: 50 },
];

const modeKey = (m: Mode) => `${m.kind}-${m.value}`;
const LINE = 44; // px, must match the line height used below

export function TypingTest() {
  const [mode, setMode] = useState<Mode>(MODES[1]);
  const [words, setWords] = useState<string[]>([]);
  const [typed, setTyped] = useState<string[]>([""]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [done, setDone] = useState(false);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [focused, setFocused] = useState(true);
  const [best, setBest] = useState<Record<string, number>>({});
  const [offset, setOffset] = useState(0);

  const keys = useRef({ total: 0, correct: 0, errorsThisSecond: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const reset = useCallback((m: Mode = mode) => {
    setWords(randomWords(m.kind === "words" ? m.value : 220));
    setTyped([""]);
    setStartedAt(null);
    setDone(false);
    setSamples([]);
    setOffset(0);
    keys.current = { total: 0, correct: 0, errorsThisSecond: 0 };
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [mode]);

  useEffect(() => {
    reset(mode);
    try {
      setBest(JSON.parse(localStorage.getItem("nulo-type-best") ?? "{}"));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = typed.length - 1;

  // Characters typed correctly in finished words (plus the spaces between them),
  // and the correct prefix of the word in progress.
  const counts = useMemo(() => {
    let correct = 0;
    let all = 0;
    typed.forEach((t, i) => {
      const w = words[i] ?? "";
      const finished = i < current;
      all += t.length + (finished ? 1 : 0);
      if (finished) {
        if (t === w) correct += w.length + 1;
      } else {
        let k = 0;
        while (k < t.length && t[k] === w[k]) k++;
        correct += k;
      }
    });
    return { correct, all };
  }, [typed, words, current]);

  const elapsed = startedAt ? Math.max((done ? now : now) - startedAt, 1) / 1000 : 0;
  const wpm = elapsed ? Math.round((counts.correct / 5 / elapsed) * 60) : 0;
  const raw = elapsed ? Math.round((counts.all / 5 / elapsed) * 60) : 0;
  const accuracy = keys.current.total ? Math.round((keys.current.correct / keys.current.total) * 100) : 100;

  const finish = useCallback(() => {
    setDone(true);
    setNow(Date.now());
  }, []);

  // Clock + per-second samples
  useEffect(() => {
    if (!startedAt || done) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const secs = Math.floor((t - startedAt) / 1000);
      if (mode.kind === "time" && secs >= mode.value) finish();
    }, 100);
    return () => window.clearInterval(id);
  }, [startedAt, done, mode, finish]);

  useEffect(() => {
    if (!startedAt || done) return;
    const secs = Math.floor(elapsed);
    if (secs > 0 && secs > samples.length) {
      setSamples((s) => [...s, { t: secs, wpm, raw, errors: keys.current.errorsThisSecond }]);
      keys.current.errorsThisSecond = 0;
    }
  }, [elapsed, startedAt, done, samples.length, wpm, raw]);

  // Save personal best
  useEffect(() => {
    if (!done || wpm <= 0) return;
    const k = modeKey(mode);
    if (!best[k] || wpm > best[k]) {
      const next = { ...best, [k]: wpm };
      setBest(next);
      try {
        localStorage.setItem("nulo-type-best", JSON.stringify(next));
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // Keep the active line in view (show three lines, active one in the middle)
  useLayoutEffect(() => {
    const el = boxRef.current?.querySelector<HTMLElement>(`[data-word="${current}"]`);
    if (!el) return;
    const top = el.offsetTop;
    setOffset(top > LINE ? top - LINE : 0);
  }, [current, words]);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Tab" || e.key === "Escape") {
      e.preventDefault();
      reset();
      return;
    }
    if (done) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "Backspace") {
      e.preventDefault();
      setTyped((prev) => {
        const next = [...prev];
        const cur = next[next.length - 1];
        if (cur.length > 0) next[next.length - 1] = cur.slice(0, -1);
        else if (next.length > 1 && next[next.length - 2] !== words[next.length - 2]) next.pop();
        return next;
      });
      return;
    }

    if (e.key === " ") {
      e.preventDefault();
      if (typed[current].length === 0) return;
      keys.current.total++;
      if (typed[current] === words[current]) keys.current.correct++;
      else keys.current.errorsThisSecond++;
      if (current + 1 >= words.length) {
        finish();
        return;
      }
      setTyped((p) => [...p, ""]);
      return;
    }

    if (e.key.length !== 1) return;
    e.preventDefault();
    if (!startedAt) {
      const t = Date.now();
      setStartedAt(t);
      setNow(t);
    }
    const w = words[current] ?? "";
    const cur = typed[current];
    if (cur.length >= w.length + 12) return;
    keys.current.total++;
    if (w[cur.length] === e.key) keys.current.correct++;
    else keys.current.errorsThisSecond++;
    const nextWord = cur + e.key;
    setTyped((p) => {
      const n = [...p];
      n[n.length - 1] = nextWord;
      return n;
    });
    // Word mode ends on the last correct character of the last word
    if (mode.kind === "words" && current === words.length - 1 && nextWord === w) {
      keys.current.total++;
      keys.current.correct++;
      window.setTimeout(finish, 0);
    }
  }

  const remaining = mode.kind === "time" ? Math.max(mode.value - Math.floor(elapsed), 0) : null;
  const progress = mode.kind === "time" ? `${remaining}` : `${Math.min(current, words.length)}/${words.length}`;

  return (
    <div className="mx-auto max-w-4xl">
      {/* Mode bar */}
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex border border-line" role="radiogroup" aria-label="Test length">
          {MODES.map((m) => {
            const active = modeKey(m) === modeKey(mode);
            return (
              <button
                key={modeKey(m)}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setMode(m);
                  reset(m);
                }}
                className={`h-8 px-3.5 text-[12px] ${active ? "bg-invert-bg text-invert-fg" : "text-muted hover:text-fg"}`}
              >
                {m.kind === "time" ? `${m.value}s` : `${m.value} words`}
              </button>
            );
          })}
        </div>
        <div className="text-[12px] text-muted">
          Best for this mode: <span className="text-fg">{best[modeKey(mode)] ? `${best[modeKey(mode)]} wpm` : "none yet"}</span>
        </div>
      </div>

      {!done ? (
        <div>
          <div className="mb-4 flex items-baseline gap-6 font-mono">
            <span className="text-3xl tabular-nums">{progress}</span>
            {startedAt && (
              <span className="text-[13px] text-muted tabular-nums">
                {wpm} wpm · {accuracy}%
              </span>
            )}
          </div>

          <div
            className="relative cursor-text"
            onClick={() => inputRef.current?.focus()}
            style={{ height: LINE * 3 }}
          >
            <input
              ref={inputRef}
              className="absolute h-0 w-0 opacity-0"
              aria-label="Type the words shown"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onKeyDown={onKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              value=""
              onChange={() => {}}
            />
            <div className={`h-full overflow-hidden transition-[filter] ${focused ? "" : "blur-[3px]"}`}>
              <div
                ref={boxRef}
                className="relative flex flex-wrap font-mono text-[26px] transition-transform duration-150"
                style={{ lineHeight: `${LINE}px`, transform: `translateY(${-offset}px)` }}
              >
                {words.map((w, i) => (
                  <Word key={i} index={i} word={w} typed={typed[i]} active={i === current} past={i < current} />
                ))}
              </div>
            </div>
            {!focused && (
              <div className="absolute inset-0 flex items-center justify-center text-[13px] text-muted">
                Click here or press any key to focus
              </div>
            )}
          </div>

          <p className="mt-10 text-[12px] text-muted">
            <kbd className="border border-line px-1.5 py-0.5 font-mono">tab</kbd> restart ·{" "}
            <kbd className="border border-line px-1.5 py-0.5 font-mono">esc</kbd> restart
          </p>
        </div>
      ) : (
        <Results
          wpm={wpm}
          raw={raw}
          accuracy={accuracy}
          seconds={Math.round(elapsed)}
          samples={samples}
          mode={mode}
          isBest={best[modeKey(mode)] === wpm}
          onRestart={() => reset()}
        />
      )}
    </div>
  );
}

function Word({
  word,
  typed = "",
  active,
  past,
  index,
}: {
  word: string;
  typed?: string;
  active: boolean;
  past: boolean;
  index: number;
}) {
  const extra = typed.slice(word.length);
  const wrongWord = past && typed !== word;
  return (
    <span data-word={index} className={`relative mr-[0.6em] ${wrongWord ? "underline decoration-[#e5484d] decoration-2 underline-offset-[6px]" : ""}`}>
      {word.split("").map((ch, i) => {
        const t = typed[i];
        const cls = t === undefined ? "text-muted/60" : t === ch ? "text-fg" : "text-[#e5484d]";
        return (
          <span key={i} className={`relative ${cls}`}>
            {active && i === typed.length && <Caret />}
            {ch}
          </span>
        );
      })}
      {extra && <span className="text-[#e5484d]/70">{extra}</span>}
      {active && typed.length >= word.length && <Caret end />}
    </span>
  );
}

function Caret({ end = false }: { end?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-[8px] h-[28px] w-[2px] animate-pulse bg-fg ${end ? "right-[-2px]" : "left-[-1px]"}`}
    />
  );
}

function Results({
  wpm,
  raw,
  accuracy,
  seconds,
  samples,
  mode,
  isBest,
  onRestart,
}: {
  wpm: number;
  raw: number;
  accuracy: number;
  seconds: number;
  samples: Sample[];
  mode: Mode;
  isBest: boolean;
  onRestart: () => void;
}) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
        <Stat label="wpm" value={wpm} big note={isBest ? "personal best" : undefined} />
        <Stat label="accuracy" value={`${accuracy}%`} />
        <Stat label="raw" value={raw} />
        <Stat label={mode.kind === "time" ? "seconds" : "time"} value={`${seconds}s`} />
      </div>
      <div className="mt-6 nulo-panel p-4">
        <p className="nulo-label mb-3">Speed over time</p>
        <Chart samples={samples} />
      </div>
      <div className="mt-6 flex gap-2">
        <button type="button" className="nulo-btn nulo-btn-solid" onClick={onRestart}>
          Try again
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, big, note }: { label: string; value: string | number; big?: boolean; note?: string }) {
  return (
    <div className="bg-bg p-5">
      <p className="nulo-label">{label}</p>
      <p className={`mt-2 font-mono tabular-nums ${big ? "text-5xl" : "text-3xl"}`}>{value}</p>
      {note && <p className="mt-1 text-[12px] text-muted">{note}</p>}
    </div>
  );
}

function Chart({ samples }: { samples: Sample[] }) {
  if (samples.length < 2) return <p className="text-[13px] text-muted">Type for a few seconds to see a chart.</p>;
  const W = 800;
  const H = 180;
  const pad = 28;
  const max = Math.max(20, ...samples.map((s) => Math.max(s.wpm, s.raw))) * 1.1;
  const x = (i: number) => pad + (i / (samples.length - 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
  const path = (key: "wpm" | "raw") => samples.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(s[key]).toFixed(1)}`).join(" ");
  const ticks = [0, Math.round(max / 2), Math.round(max)];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Words per minute for each second of the test">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad} x2={W - pad} y1={y(t)} y2={y(t)} stroke="var(--line)" />
          <text x={4} y={y(t) + 4} fontSize="10" fill="var(--muted)">
            {t}
          </text>
        </g>
      ))}
      <path d={path("raw")} fill="none" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="4 4" />
      <path d={path("wpm")} fill="none" stroke="var(--fg)" strokeWidth="2" />
      {samples.map((s, i) =>
        s.errors > 0 ? <circle key={i} cx={x(i)} cy={y(s.wpm)} r="3" fill="#e5484d" /> : null,
      )}
      <text x={W - pad} y={14} fontSize="10" fill="var(--muted)" textAnchor="end">
        solid: wpm · dashed: raw · dots: errors
      </text>
    </svg>
  );
}
