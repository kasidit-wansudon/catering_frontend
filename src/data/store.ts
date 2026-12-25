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
let loaded = false;

function read(): DemoData {
  if (!loaded) {
    loaded = true;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved && Object.keys(sample).every((k) => Array.isArray(saved[k]))) data = saved;
    } catch {
      // Storage is blocked or damaged: go on with the sample data.
    }
  }
  return data;
}

function commit(next: DemoData) {
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Without storage the changes last until the page is reloaded.
  }
  listeners.forEach((notify) => notify());
}

export function updateData<K extends keyof DemoData>(key: K, change: (rows: DemoData[K]) => DemoData[K]) {
  const current = read();
  commit({ ...current, [key]: change(current[key]) });
}

export const resetData = () => commit(sample);

export const useData = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    read,
    () => sample,
  );
