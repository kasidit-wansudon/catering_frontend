import type {
  FactoryProfile,
  PriceBookEntry,
  ProcurementOrder,
  QuoteRecord,
  Recipe,
  StockSnapshot,
} from "@/data/mock-dashboard";
import type { CsvRecord } from "@/lib/csv";

export type ImportResult<T> = { rows: T[]; skipped: number };

// Column names are compared without case, spaces and underscores: costPerPlate = cost_per_plate.
const reader = (record: CsvRecord) => {
  const simple = (s: string) => s.toLowerCase().replace(/[\s_]/g, "");
  const values = new Map(Object.entries(record).map(([k, v]) => [simple(k), v]));
  const text = (key: string, fallback = "") => values.get(simple(key)) || fallback;
  const number = (key: string) => {
    const value = Number(text(key, "0").replace(/[฿,%\s]/g, ""));
    if (!Number.isFinite(value) || value < 0) throw new Error(`${key} is not a valid number`);
    return value;
  };
  const required = (key: string) => {
    const value = text(key);
    if (!value) throw new Error(`${key} is missing`);
    return value;
  };
  const oneOf = <T extends string>(key: string, options: readonly T[]) => {
    const value = text(key, options[0]) as T;
    if (!options.includes(value)) throw new Error(`${key} is unknown`);
    return value;
  };
  return { text, number, required, oneOf };
};

const importer =
  <T>(read: (r: ReturnType<typeof reader>) => T) =>
  (records: CsvRecord[]): ImportResult<T> => {
    const rows: T[] = [];
    for (const record of records) {
      try {
        rows.push(read(reader(record)));
      } catch {
        // Counted below, the page tells the user how many rows were left out.
      }
    }
    return { rows, skipped: records.length - rows.length };
  };

export const FACTORY_STATUS = ["พร้อมใช้งาน", "ระหว่างซ่อมบำรุง", "กำลังขยาย"] as const;
export const QUOTE_STATUS = ["ร่าง", "ส่งแล้ว", "อนุมัติ"] as const;
export const ORDER_STATUS = ["รออนุมัติ", "สั่งซื้อแล้ว", "รับเข้าแล้ว"] as const;

export const importRecipes = importer<Omit<Recipe, "ingredients">>((r) => ({
  name: r.required("name"),
  category: r.text("category", "-"),
  factory: r.text("factory", "-"),
  portions: r.number("portions"),
  costPerPlate: r.number("costPerPlate"),
  margin: r.number("margin"),
}));

export const importFactories = importer<FactoryProfile>((r) => ({
  name: r.required("name"),
  location: r.text("location", "-"),
  capacityPerDay: r.number("capacityPerDay"),
  activeContracts: r.number("activeContracts"),
  kitchenLead: r.text("kitchenLead", "-"),
  status: r.oneOf("status", FACTORY_STATUS),
}));

export const importPriceBook = importer<PriceBookEntry>((r) => {
  const avgCost = r.number("avgCost");
  const lastWeekCost = r.number("lastWeekCost");
  return {
    ingredient: r.required("ingredient"),
    category: r.text("category", "-"),
    avgCost,
    lastWeekCost,
    recommendedPrice: r.number("recommendedPrice"),
    variance: Math.round((avgCost - lastWeekCost) * 100) / 100,
  };
});

export const importQuotes = importer<QuoteRecord>((r) => ({
  id: r.required("id"),
  client: r.required("client"),
  plant: r.text("plant", "-"),
  mealCount: r.number("mealCount"),
  pricePerHead: r.number("pricePerHead"),
  status: r.oneOf("status", QUOTE_STATUS),
  effectiveDate: r.text("effectiveDate", "-"),
  note: r.text("note"),
}));

export const importOrders = importer<ProcurementOrder>((r) => ({
  poNumber: r.required("poNumber"),
  supplier: r.required("supplier"),
  itemSummary: r.text("itemSummary", "-"),
  eta: r.text("eta", "-"),
  status: r.oneOf("status", ORDER_STATUS),
  total: r.number("total"),
}));

export const importStock = importer<StockSnapshot>((r) => {
  const coverageDays = r.number("coverageDays");
  return {
    ingredient: r.required("ingredient"),
    onHand: r.number("onHand"),
    uom: r.text("uom", "หน่วย"),
    coverageDays,
    status: stockStatus(coverageDays),
  };
});

export function stockStatus(coverageDays: number): StockSnapshot["status"] {
  if (coverageDays < 2.5) return "วิกฤต";
  return coverageDays < 4 ? "เริ่มตึง" : "พร้อมใช้";
}

// Days of cover follow the stock at an unchanged daily use.
export function adjustStock(row: StockSnapshot, change: number): StockSnapshot | null {
  const onHand = row.onHand + change;
  if (onHand < 0) return null;
  const dailyUse = row.dailyUse ?? (row.coverageDays > 0 ? row.onHand / row.coverageDays : 0);
  const coverageDays = dailyUse > 0 ? Math.round((onHand / dailyUse) * 10) / 10 : row.coverageDays;
  return { ...row, onHand, coverageDays, status: stockStatus(coverageDays), ...(dailyUse > 0 && { dailyUse }) };
}

// The first number of a form that cannot be saved, as a sentence. An emptied field is NaN.
export function numberError(fields: Record<string, number>): string | null {
  for (const [label, value] of Object.entries(fields)) {
    if (!Number.isFinite(value)) return `ใส่ตัวเลขในช่อง "${label}" ก่อน`;
    if (value < 0) return `"${label}" ต้องไม่ติดลบ`;
  }
  return null;
}

// Rows of a purchase order: empty ones are left out, half filled ones are not saved without a word.
export function orderItems<T extends { name: string; qty: number; price: number }>(rows: T[]): { items: T[] } | { error: string } {
  if (rows.some((r) => !r.name.trim() && (r.qty || r.price))) return { error: "ใส่ชื่อวัตถุดิบในแถวที่มีปริมาณหรือราคา" };
  const items = rows.filter((r) => r.name.trim());
  if (items.length === 0) return { error: "ใส่วัตถุดิบอย่างน้อย 1 รายการ" };
  if (items.some((r) => !(r.qty > 0) || !(r.price >= 0))) return { error: "ปริมาณต้องมากกว่า 0 และราคาต้องไม่ติดลบ" };
  return { items };
}

// The chosen name while it is still in the list, otherwise the first one.
export const pickName = (chosen: string, rows: { name: string }[]) =>
  rows.some((r) => r.name === chosen) ? chosen : rows[0]?.name ?? "";

// Rows with a known key replace the old ones, the others are added at the end.
export function mergeBy<T extends object>(key: keyof T, current: T[], incoming: Partial<T>[], blank?: Partial<T>): T[] {
  const result = [...current];
  for (const row of incoming) {
    const index = result.findIndex((r) => r[key] === row[key]);
    if (index >= 0) result[index] = { ...result[index], ...row };
    else result.push({ ...blank, ...row } as T);
  }
  return result;
}

// Imported stock comes with its own days of cover, so the daily use is worked out again.
export const mergeStock = (current: StockSnapshot[], incoming: StockSnapshot[]) =>
  mergeBy("ingredient", current, incoming.map((row) => ({ ...row, dailyUse: undefined })));

export function nextNumber(ids: string[], prefix: string, digits: number) {
  const highest = Math.max(0, ...ids.filter((id) => id.startsWith(prefix)).map((id) => Number(id.slice(prefix.length)) || 0));
  return prefix + String(highest + 1).padStart(digits, "0");
}
