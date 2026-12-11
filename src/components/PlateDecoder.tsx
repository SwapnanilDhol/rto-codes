"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import IndianPlate from "@/components/IndianPlate";
import { trackEvent } from "@/lib/analytics";
import { decodePlate } from "@/lib/plate";

const EXAMPLES = ["MH 12 AB 1234", "DL 4C AF 1234", "KA 01 MJ 2020", "TG 07 K 4321", "22 BH 1234 AA"];
const MAX_LENGTH = 16;

/**
 * Renders inside <Suspense>: useSearchParams reads the ?plate= a shared link
 * arrives with, which opts this component out of prerendering.
 */
export default function PlateDecoder() {
  const searchParams = useSearchParams();
  const [value, setValue] = useState(() => searchParams.get("plate") ?? "");
  const result = useMemo(() => decodePlate(value), [value]);

  // Keep the URL shareable. Debounced, because browsers rate-limit history updates.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const plate = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      const url = plate ? `${window.location.pathname}?plate=${plate}` : window.location.pathname;
      if (url !== `${window.location.pathname}${window.location.search}`) {
        window.history.replaceState(null, "", url);
      }
      if (result.kind === "standard" || result.kind === "bh") {
        if (result.complete) trackEvent("decode_plate", { kind: result.kind });
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [result, value]);

  const decoded = result.kind === "standard" || result.kind === "bh" ? result : null;

  return (
    <div>
      <label htmlFor="plate-input" className="text-sm font-semibold">
        Vehicle number
      </label>
      <input
        id="plate-input"
        value={value}
        onChange={(event) => setValue(event.target.value.slice(0, MAX_LENGTH))}
        placeholder="MH 12 AB 1234"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        inputMode="text"
        aria-describedby="plate-result"
        className="mt-2 w-full rounded-[18px] border border-slate-300 bg-white px-5 py-4 font-mono text-2xl font-semibold uppercase tracking-[0.12em] text-slate-950 outline-none transition placeholder:text-slate-300 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/15 dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-600 dark:focus:border-sky-400"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Try</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setValue(example)}
            className="cursor-pointer rounded-full border border-slate-200/90 bg-white/80 px-3 py-1.5 font-mono text-xs font-semibold tracking-[0.06em] transition hover:border-sky-300 hover:text-sky-700 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-sky-400/40 dark:hover:text-sky-300"
          >
            {example}
          </button>
        ))}
      </div>

      <div id="plate-result" aria-live="polite" className="mt-6">
        {result.kind === "empty" ? (
          <p className="text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            Type a number plate to see the state, the RTO office and what the rest of it means.
          </p>
        ) : null}

        {result.kind === "unknown" ? (
          <div className="rounded-[20px] border border-amber-300 bg-amber-50 p-5 dark:border-amber-400/20 dark:bg-amber-400/8">
            <p className="text-[15px] leading-7 text-amber-950 dark:text-amber-50/90">{result.message}</p>
            <p className="mt-2 text-sm">
              <Link
                href="/blog/special-number-plates-in-india"
                className="font-medium text-amber-900 underline-offset-4 hover:underline dark:text-amber-200"
              >
                Read about special plate types
              </Link>
            </p>
          </div>
        ) : null}

        {decoded ? (
          <div>
            <div className="grid gap-5 sm:grid-cols-[minmax(0,320px)_minmax(0,1fr)] sm:items-center">
              <IndianPlate primaryCode={decoded.formatted} />
              <p className="text-lg font-semibold leading-7 tracking-[-0.01em]">{decoded.headline}</p>
            </div>

            <ol className="mt-5 grid gap-3 sm:grid-cols-2">
              {decoded.parts.map((part) => {
                const body = (
                  <>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
                      {part.label}
                    </p>
                    <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="font-mono text-2xl font-semibold tracking-[0.08em] text-sky-600 dark:text-sky-400">
                        {part.value}
                      </span>
                      <span className="text-base font-semibold tracking-[-0.01em]">{part.meaning}</span>
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{part.detail}</p>
                  </>
                );
                const className =
                  "block h-full rounded-[20px] border border-slate-200/80 bg-white/80 p-5 dark:border-white/10 dark:bg-white/[0.03]";
                return (
                  <li key={part.label}>
                    {part.href ? (
                      <Link
                        href={part.href}
                        className={`${className} transition duration-200 hover:border-sky-300 dark:hover:border-sky-400/40`}
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className={className}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ol>

            {decoded.notes.length > 0 ? (
              <ul className="mt-4 grid gap-2">
                {decoded.notes.map((note) => (
                  <li
                    key={note}
                    className="rounded-[16px] border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/8 dark:text-amber-50/90"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
