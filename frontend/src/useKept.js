import { useEffect, useState } from "react";
import { getToken } from "./auth";

// State that survives switching tabs. It lives in memory only and is dropped when the login changes.
const values = new Map(), listeners = new Map();
let owner = null;

export function useKept(key, initial) {
  if (owner !== getToken()) { values.clear(); owner = getToken(); }
  if (!values.has(key)) values.set(key, typeof initial === "function" ? initial() : initial);
  const [, redraw] = useState(0);
  useEffect(() => {
    const set = listeners.get(key) || listeners.set(key, new Set()).get(key);
    const update = () => redraw((n) => n + 1);
    set.add(update);
    update();
    return () => set.delete(update);
  }, [key]);
  return [values.get(key), (next) => {
    values.set(key, typeof next === "function" ? next(values.get(key)) : next);
    listeners.get(key)?.forEach((update) => update());
  }];
}
