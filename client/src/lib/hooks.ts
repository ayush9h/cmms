import { useEffect, useReducer, useRef, useState } from "react";
import { getJson } from "./api";

// Search, filters and paging for the list pages. Anything that narrows the
// result set sends you back to page 1, so that rule lives here once.
function listReducer(s: any, a: any) {
  switch (a.type) {
    case "q":
      return { ...s, q: a.value, page: 1 };
    // `patch` may touch several keys at once (e.g. a shop narrows the machines)
    case "filter":
      return { ...s, filters: { ...s.filters, ...a.patch }, page: 1 };
    case "clear":
      return { ...s, filters: s.blank, page: 1 };
    case "reset":
      return { ...s, q: "", filters: s.blank, page: 1 };
    case "size":
      return { ...s, size: a.value, page: 1 };
    case "page":
      return { ...s, page: a.value };
    case "retry":
      return { ...s, nonce: s.nonce + 1 };
    default:
      return s;
  }
}

export function useListState(blank: Record<string, any>) {
  return useReducer(listReducer, blank, (b) => ({
    blank: b,
    filters: b,
    q: "",
    page: 1,
    size: 25,
    nonce: 0,
  }));
}

// Keeps machine ids whose shop is still selected, when the shop filter changes.
export const narrowMachines = (
  ids: string[],
  areas: string[],
  assets: any[],
) => {
  if (!areas.length) return ids;
  const areaOf = new Map(assets.map((a) => [a.id, a.area]));
  return ids.filter((id) => areas.includes(areaOf.get(id)));
};

type Json = { data: any; error: any; busy: boolean };

// last data per url
const seen = new Map<string, any>();
export const clearSeen = () => seen.clear();

export function useJson(url: string | null | undefined, nonce = 0): Json {
  const [state, setState] = useState<Json>(() => ({
    data: (url && seen.get(url)) ?? null,
    error: null,
    busy: true,
  }));
  useEffect(() => {
    if (!url) {
      setState({ data: null, error: null, busy: false });
      return;
    }
    const ctl = new AbortController();
    setState((s) => ({ ...s, data: seen.get(url) ?? s.data, busy: true }));
    getJson(url, { signal: ctl.signal })
      .then((data) => {
        seen.delete(url);
        seen.set(url, data);
        if (seen.size > 50) seen.delete(seen.keys().next().value!); // drop oldest
        setState({ data, error: null, busy: false });
      })
      .catch(
        (error) =>
          !ctl.signal.aborted &&
          setState((s) => ({ ...s, error, busy: false })),
      );
    return () => ctl.abort();
  }, [url, nonce]);
  return state;
}

export function useCountUp(target: number | null | undefined, ms = 700) {
  const [value, setValue] = useState<number | null>(0);
  const shown = useRef(0);
  useEffect(() => {
    if (target == null) {
      setValue(null);
      return;
    }
    const from = Number.isFinite(shown.current) ? shown.current : 0;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      from === target
    ) {
      shown.current = target;
      return setValue(target);
    }
    const start = performance.now();
    let raf: number;
    const tick = (now) => {
      const k = Math.min(1, (now - start) / ms);
      shown.current = from + (target - from) * (1 - (1 - k) ** 3);
      setValue(shown.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

export function useDebounced(value, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}
