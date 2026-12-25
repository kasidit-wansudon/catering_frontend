import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "@/lib/csv";
import { formatDate, formatDateTime } from "@/lib/format";
import { adjustStock, importOrders, importPriceBook, importQuotes, importRecipes, importStock, mergeBy, nextNumber } from "@/lib/importers";
import { quotes, recipes, stockLevels } from "@/data/mock-dashboard";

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
  it("cannot go below zero", () => {
    expect(adjustStock(chicken, -851)).toBeNull();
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
});
