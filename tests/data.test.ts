import { readdirSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseCsv, toCsv } from "@/lib/csv";
import { formatDate, formatDateTime } from "@/lib/format";
import { adjustStock, importOrders, importPriceBook, importQuotes, importRecipes, importStock, mergeBy, mergeStock, nextNumber, numberError, orderItems, pickName } from "@/lib/importers";
import { quotes, recipes, stockLevels } from "@/data/mock-dashboard";
import nextConfig from "../next.config.mjs";

describe("csv", () => {
  it("keeps commas, quotes and line breaks through export and import", () => {
    const rows = [{ name: 'แกง "พิเศษ", เผ็ด', note: "บรรทัด 1\nบรรทัด 2" }];
    expect(parseCsv("\uFEFF" + toCsv(["name", "note"], rows))).toEqual(rows);
  });
  it("reads files from Excel and ignores empty lines", () => {
    expect(parseCsv("a,b\r\n1, 2 \r\n\r\n,\r\n")).toEqual([{ a: "1", b: "2" }]);
    expect(parseCsv("")).toEqual([]);
  });
});

describe("importers", () => {
  it("read back what the pages export", () => {
    const csv = toCsv(["id", "client", "plant", "mealCount", "pricePerHead", "status", "effectiveDate", "note"], quotes);
    expect(importQuotes(parseCsv(csv))).toEqual({ rows: quotes, skipped: 0 });
  });
  it("accept the older snake_case column names", () => {
    expect(importRecipes([{ name: "x", cost_per_plate: "12.5", portions: "10", margin: "20%" }]).rows[0]).toMatchObject({ costPerPlate: 12.5, margin: 20 });
  });
  it("leave out rows without key, with bad numbers or an unknown status", () => {
    const row = { poNumber: "PO-1", supplier: "A", total: "5", status: "รออนุมัติ" };
    const { rows, skipped } = importOrders([row, { ...row, poNumber: "" }, { ...row, total: "abc" }, { ...row, status: "?" }]);
    expect([rows.length, skipped]).toEqual([1, 3]);
  });
  it("calculate the price change and the stock status", () => {
    expect(importPriceBook([{ ingredient: "x", avgCost: "10", lastWeekCost: "12", variance: "99" }]).rows[0].variance).toBe(-2);
    expect(importStock([{ ingredient: "x", onHand: "5", coverageDays: "1", status: "พร้อมใช้" }]).rows[0].status).toBe("วิกฤต");
  });
});

describe("mergeBy", () => {
  it("updates known rows, keeps their other fields and adds new ones", () => {
    const result = mergeBy("name", recipes, [{ name: recipes[0].name, margin: 50 }, { name: "ใหม่" }], { ingredients: [] });
    expect(result).toHaveLength(recipes.length + 1);
    expect(result[0]).toEqual({ ...recipes[0], margin: 50 });
    expect(result[recipes.length].ingredients).toEqual([]);
  });
});

describe("stock", () => {
  const chicken = stockLevels[0]; // 850 on hand for 2.1 days
  it("changes the days of cover in proportion", () => {
    expect(adjustStock(chicken, 850)).toMatchObject({ onHand: 1700, coverageDays: 4.2, status: "พร้อมใช้" });
    expect(adjustStock(chicken, -850)).toMatchObject({ onHand: 0, coverageDays: 0, status: "วิกฤต" });
  });
  it("comes back from zero with the same daily use", () => {
    const back = adjustStock(adjustStock(chicken, -850)!, 850)!;
    expect(back).toMatchObject({ onHand: 850, coverageDays: 2.1, status: "วิกฤต" });
    expect(adjustStock(back, 10000)).toMatchObject({ onHand: 10850, coverageDays: 26.8, status: "พร้อมใช้" });
  });
  it("takes a new daily use from an imported file", () => {
    const adjusted = adjustStock(chicken, 850)!;
    const [row] = mergeStock([adjusted], [{ ...chicken, onHand: 100, coverageDays: 1 }]);
    expect(adjustStock(row, 100)).toMatchObject({ onHand: 200, coverageDays: 2 });
  });
  it("cannot go below zero", () => {
    expect(adjustStock(chicken, -851)).toBeNull();
  });
});

describe("what is typed into the tables and forms", () => {
  it("negative and empty numbers are refused with a sentence", () => {
    expect(numberError({ คงเหลือ: 0, Coverage: 2.5 })).toBeNull();
    expect(numberError({ คงเหลือ: 1, Coverage: -5 })).toBe('"Coverage" ต้องไม่ติดลบ');
    expect(numberError({ คงเหลือ: NaN })).toBe('ใส่ตัวเลขในช่อง "คงเหลือ" ก่อน');
  });
  it("an order row with an amount needs a name, empty rows are left out", () => {
    const chicken = { name: "ไก่", qty: 10, price: 100 };
    const empty = { name: " ", qty: 0, price: 0 };
    expect(orderItems([chicken, empty])).toEqual({ items: [chicken] });
    expect(orderItems([chicken, { ...empty, qty: 5, price: 1000 }])).toHaveProperty("error");
    expect(orderItems([empty])).toHaveProperty("error");
    expect(orderItems([{ ...chicken, qty: NaN }])).toHaveProperty("error");
  });
  it("a deleted kitchen is not chosen any more", () => {
    const rows = [{ name: "ระยอง" }, { name: "ชลบุรี" }];
    expect(pickName("ชลบุรี", rows)).toBe("ชลบุรี");
    expect(pickName("กรุงเทพฯ", rows)).toBe("ระยอง");
    expect(pickName("", [])).toBe("");
  });
});

describe("two open tabs", () => {
  const KEY = "catering-demo-v1";
  let disk: Record<string, string>;
  let onStorage: (event: { key: string | null }) => void;
  beforeEach(() => {
    disk = {};
    vi.resetModules();
    vi.stubGlobal("localStorage", { getItem: (k: string) => disk[k] ?? null, setItem: (k: string, v: string) => { disk[k] = v; } });
    vi.stubGlobal("window", { addEventListener: (_: string, f: typeof onStorage) => { onStorage = f; }, removeEventListener: () => {} });
  });
  it("a change keeps what the other tab saved in the meantime", async () => {
    const store = await import("@/data/store");
    store.updateData("quotes", (rows) => rows.slice(1));
    const other = JSON.parse(disk[KEY]);
    disk[KEY] = JSON.stringify({ ...other, quotes: [...other.quotes, { ...quotes[0], id: "QT-NEW" }] });
    store.updateData("factories", (rows) => rows.slice(1));
    const saved = JSON.parse(disk[KEY]);
    expect(saved.quotes.at(-1).id).toBe("QT-NEW");
    expect(saved.factories).toHaveLength(other.factories.length - 1);
  });
  it("shows what the other tab saved", async () => {
    const store = await import("@/data/store");
    const notify = vi.fn();
    store.subscribe(notify);
    const before = store.getData();
    expect(store.getData()).toBe(before);
    disk[KEY] = JSON.stringify({ ...before, recipes: [] });
    onStorage({ key: KEY });
    expect(notify).toHaveBeenCalledOnce();
    expect(store.getData().recipes).toEqual([]);
  });
  it("works without storage", async () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
    const store = await import("@/data/store");
    store.updateData("quotes", () => []);
    store.updateData("recipes", () => []);
    expect(store.getData()).toMatchObject({ quotes: [], recipes: [] });
  });
});

it("numbers go on from the highest one", () => {
  expect(nextNumber(["PO-8249", "PO-8253", "X-9999"], "PO-", 4)).toBe("PO-8254");
  expect(nextNumber(["QT-2025-021"], "QT-2026-", 3)).toBe("QT-2026-001");
});

it("dates are shown in Thai, other text stays", () => {
  expect(formatDate("2026-01-15")).toBe("15 ม.ค. 2026");
  expect(formatDateTime("2025-12-24T05:00")).toBe("24 ธ.ค. 05:00 น.");
  expect(formatDate("Q1")).toBe("Q1");
});

describe("styles", () => {
  it("draw drop-downs ourselves, not the way Safari and Firefox do", () => {
    const rule = readFileSync("src/app/globals.css", "utf8").match(/^select[^{]*\{([^}]*)\}/m)?.[1];
    expect(rule).toContain("appearance: none");
    expect(rule).toContain("background: #fff");
  });
  it("text in the brand red uses the darker shade, which can be read on white", () => {
    const pages = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
    for (const page of pages) expect(readFileSync(`src/${page}`, "utf8"), page).not.toMatch(/text-ember(?!-dark)|text-ink\/(40|50|60)/);
  });
});

describe("safety headers", () => {
  it("are sent with every page", async () => {
    const [rule] = await nextConfig.headers!();
    const sent = Object.fromEntries(rule.headers.map((h: { key: string; value: string }) => [h.key, h.value]));
    expect(rule.source).toBe("/:path*");
    expect(sent).toMatchObject({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "strict-origin-when-cross-origin" });
  });
});
