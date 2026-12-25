"use client";

import { useSyncExternalStore } from "react";
import {
  factories,
  priceBook,
  procurementOrders,
  quotes,
  recipes,
  stockAdjustments,
  stockLevels,
} from "@/data/mock-dashboard";

// All pages share one set of demo data. Changes are kept in this browser only.
const sample = { recipes, factories, priceBook, quotes, orders: procurementOrders, stock: stockLevels, adjustments: stockAdjustments };
export type DemoData = typeof sample;

const KEY = "catering-demo-v1";
const listeners = new Set<() => void>();
let data: DemoData = sample;
let saved: string | null | undefined; // what `data` was read from; undefined: not read yet

// Another tab may have saved something since. Without a change `data` stays the same object.
function refresh() {
  try {
    const now = localStorage.getItem(KEY);
    if (now === saved) return;
    saved = now;
    const stored = JSON.parse(now ?? "null");
    data = stored && Object.keys(sample).every((k) => Array.isArray(stored[k])) ? stored : sample;
  } catch {
    // Storage is blocked or damaged: go on with what we have.
  }
}

function read(): DemoData {
  if (saved === undefined) refresh();
  return data;
}

function commit(next: DemoData) {
  data = next;
  try {
    const text = JSON.stringify(next);
    localStorage.setItem(KEY, text);
    saved = text;
  } catch {
    // Without storage the changes last until the page is reloaded.
  }
  listeners.forEach((notify) => notify());
}

export function updateData<K extends keyof DemoData>(key: K, change: (rows: DemoData[K]) => DemoData[K]) {
  refresh();
  commit({ ...data, [key]: change(data[key]) });
}

export const resetData = () => commit(sample);

export function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return; // null: everything was cleared
    refresh();
    notify();
  };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

export const getData = read;

export const useData = () => useSyncExternalStore(subscribe, read, () => sample);
