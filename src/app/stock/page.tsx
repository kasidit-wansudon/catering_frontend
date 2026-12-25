"use client";

import Link from "next/link";
import { useState } from "react";
import type { StockSnapshot as StockRow } from "@/data/mock-dashboard";
import { NumberInput } from "@/components/ui/NumberInput";
import { CsvImport } from "@/components/ui/CsvImport";
import { updateData, useData } from "@/data/store";
import { downloadCsv, toCsv } from "@/lib/csv";
import { adjustStock, importStock, mergeStock, numberError } from "@/lib/importers";

const statusBadge = (status: string) => {
  if (status === "พร้อมใช้") return "bg-sage/30 text-pine";
  if (status === "เริ่มตึง") return "bg-sand/40 text-pine";
  return "bg-ember/10 text-ember-dark";
};

export default function StockPage() {
  const { stock: stockData, adjustments, factories } = useData();
  const [rowError, setRowError] = useState("");
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editedRows, setEditedRows] = useState<Record<string, Partial<StockRow>>>({});
  const [error, setError] = useState("");
  const [newAdjustment, setNewAdjustment] = useState({
    kitchen: "",
    item: "",
    change: "",
    reason: "",
  });

  const lowCoverage = stockData.filter((item) => item.coverageDays < 3);

  const handleEdit = (row: StockRow) => {
    setEditingItem(row.ingredient);
    setEditedRows((prev) => ({ ...prev, [row.ingredient]: {} }));
    setRowError("");
  };

  const handleSave = (row: StockRow) => {
    const { ingredient } = row;
    const edited = editedRows[ingredient] ?? {};
    const next = { ...row, ...edited };
    const wrong = numberError({ "คงเหลือ": next.onHand, Coverage: next.coverageDays });
    if (wrong) return setRowError(wrong);
    setRowError("");
    // New numbers by hand mean a new daily use; adjustStock() works it out from them.
    const recount = "onHand" in edited || "coverageDays" in edited ? { dailyUse: undefined } : {};
    updateData("stock", (prev) => prev.map((r) => (r.ingredient === ingredient ? { ...r, ...edited, ...recount } : r)));
    setEditingItem(null);
  };

  const handleExportStock = () =>
    downloadCsv(
      `stock-levels-${Date.now()}.csv`,
      toCsv(["ingredient", "onHand", "uom", "coverageDays", "status"], stockData),
    );

  const handleAddAdjustment = () => {
    const change = Number(newAdjustment.change);
    const row = stockData.find((r) => r.ingredient === newAdjustment.item);
    if (!newAdjustment.kitchen || !newAdjustment.item || !change) {
      return setError("กรอกครัว วัตถุดิบ และจำนวนที่ปรับ (ไม่เป็น 0) ก่อน");
    }
    if (!row) return setError("ไม่มีวัตถุดิบนี้ในรายการสต็อก");
    if (!adjustStock(row, change)) return setError(`ลดได้ไม่เกินที่คงเหลือ ${row.onHand.toLocaleString()} ${row.uom}`);

    setError("");
    updateData("stock", (rows) => rows.map((r) => (r.ingredient === row.ingredient ? adjustStock(r, change) ?? r : r)));
    updateData("adjustments", (logs) => [
      {
        kitchen: newAdjustment.kitchen,
        item: row.ingredient,
        change,
        reason: newAdjustment.reason || "ปรับ stock (mock)",
        timestamp: new Date().toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }),
      },
      ...logs,
    ]);
    setNewAdjustment({ kitchen: "", item: "", change: "", reason: "" });
  };

  const handleExportAdjustments = () =>
    downloadCsv(
      `stock-adjustments-${Date.now()}.csv`,
      toCsv(["kitchen", "item", "change", "reason", "timestamp"], adjustments),
    );

  return (
    <div className="min-h-screen bg-gradient-to-b from-clay/40 via-background to-white text-ink">
      <div className="grain" />
      <div className="page-shell max-w-6xl mx-auto px-6 py-10 space-y-10">
        <header className="space-y-3">
          <p className="uppercase tracking-[0.4em] text-xs text-ink/70 font-code">
            Stock control
          </p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl text-ink tracking-tight">
                สต็อกวัตถุดิบ & การปรับยอด
              </h1>
              <p className="text-ink/70 max-w-3xl mt-2 text-base sm:text-lg">
                ดูสถานะคงเหลือ คาดการณ์ coverage และประวัติการปรับยอด (mock data)
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="text-sm rounded-full border border-ink/20 px-4 py-2 hover:bg-ink/5">
                ← หน้าแรก
              </Link>
              <button
                className="rounded-full bg-ink text-clay px-5 py-3 text-sm font-semibold tracking-wide shadow-panel hover:-translate-y-0.5 transition"
                onClick={() => document.getElementById("new-adjustment")?.scrollIntoView({ behavior: "smooth" })}
              >
                + บันทึกการปรับ stock
              </button>
              <button
                className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition"
                onClick={handleExportStock}
              >
                Export สต็อก
              </button>
              <CsvImport
                title="นำเข้าสต็อก"
                convert={importStock}
                onImport={(rows) => updateData("stock", (current) => mergeStock(current, rows))}
                className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition"
              />
            </div>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">จำนวนวัตถุดิบ</p>
            <p className="text-3xl font-display">{stockData.length}</p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">วัตถุดิบเสี่ยง</p>
            <p className="text-3xl font-display">{lowCoverage.length}</p>
            <p className="text-sm text-ink/70 mt-1">coverage &lt; 3 วัน</p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">log ปรับล่าสุด</p>
            <p className="text-3xl font-display">{adjustments.length}</p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">Mock data</p>
            <p className="text-3xl font-display">100%</p>
            <p className="text-sm text-ink/70 mt-1">ยังไม่เชื่อม Odoo</p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="rounded-3xl bg-white/95 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                  รายการสต็อก
                </p>
                <h2 className="font-display text-2xl text-ink">Stock overview</h2>
              </div>
            </div>
            {rowError && <p className="text-sm text-ember-dark" role="alert">{rowError}</p>}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="text-ink/70">
                    <th className="pb-3 font-semibold">วัตถุดิบ</th>
                    <th className="pb-3 font-semibold text-center">คงเหลือ</th>
                    <th className="pb-3 font-semibold text-center">Coverage</th>
                    <th className="pb-3 font-semibold text-center">สถานะ</th>
                    <th className="pb-3 font-semibold text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {stockData.map((item) => (
                    <tr key={item.ingredient} className="border-t border-ink/5 hover:bg-clay/30 transition">
                      <td className="py-3">
                        <p className="font-semibold text-ink">{item.ingredient}</p>
                        <p className="text-xs text-ink/70">{item.uom}</p>
                      </td>
                      <td className="py-3 text-center text-ink font-semibold">
                        {editingItem === item.ingredient ? (
                          <NumberInput
                            label={`คงเหลือ ${item.ingredient}`}
                            value={editedRows[item.ingredient]?.onHand ?? item.onHand}
                            onChange={(onHand) =>
                              setEditedRows((prev) => ({
                                ...prev,
                                [item.ingredient]: {
                                  ...prev[item.ingredient],
                                  onHand,
                                },
                              }))
                            }
                            className="w-24 rounded border px-2 py-1 text-center"
                          />
                        ) : (
                          <>
                            {item.onHand.toLocaleString()} {item.uom}
                          </>
                        )}
                      </td>
                      <td className="py-3 text-center text-ink font-semibold">
                        {editingItem === item.ingredient ? (
                          <NumberInput
                            label={`Coverage ${item.ingredient}`}
                            step="0.1"
                            value={editedRows[item.ingredient]?.coverageDays ?? item.coverageDays}
                            onChange={(coverageDays) =>
                              setEditedRows((prev) => ({
                                ...prev,
                                [item.ingredient]: {
                                  ...prev[item.ingredient],
                                  coverageDays,
                                },
                              }))
                            }
                            className="w-20 rounded border px-2 py-1 text-center"
                          />
                        ) : (
                          `${item.coverageDays.toFixed(1)} วัน`
                        )}
                      </td>
                      <td className="py-3 text-center">
                        {editingItem === item.ingredient ? (
                          <select
                            aria-label={`สถานะ ${item.ingredient}`}
                            value={editedRows[item.ingredient]?.status ?? item.status}
                            onChange={(e) =>
                              setEditedRows((prev) => ({
                                ...prev,
                                [item.ingredient]: {
                                  ...prev[item.ingredient],
                                  status: e.target.value as StockRow["status"],
                                },
                              }))
                            }
                            className="rounded border px-3 py-1 text-sm"
                          >
                            <option value="พร้อมใช้">พร้อมใช้</option>
                            <option value="เริ่มตึง">เริ่มตึง</option>
                            <option value="วิกฤต">วิกฤต</option>
                          </select>
                        ) : (
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(item.status)}`}>
                            {item.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-center">
                        {editingItem === item.ingredient ? (
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => handleSave(item)}
                              className="px-3 py-1 rounded bg-pine text-white text-xs"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => { setEditingItem(null); setRowError(""); }}
                              className="px-3 py-1 rounded border text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleEdit(item)}
                            className="px-3 py-1 rounded-full border border-ink/20 hover:bg-ink/5 text-xs"
                          >
                            Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <aside id="new-adjustment" className="rounded-3xl bg-white/95 border border-white/60 shadow-panel p-6 space-y-4">
            <h2 className="font-display text-xl">บันทึกการปรับ stock</h2>
            <datalist id="kitchen-names">
              {factories.map((f) => <option key={f.name} value={f.name} />)}
            </datalist>
            <datalist id="ingredient-names">
              {stockData.map((r) => <option key={r.ingredient} value={r.ingredient} />)}
            </datalist>
            <div className="grid gap-3 text-sm">
              <label className="space-y-1">
                <span className="text-ink/70">ครัว</span>
                <input
                  type="text"
                  value={newAdjustment.kitchen}
                  onChange={(e) => setNewAdjustment((prev) => ({ ...prev, kitchen: e.target.value }))}
                  className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                  placeholder="ชื่อครัว"
                  list="kitchen-names"
                />
              </label>
              <label className="space-y-1">
                <span className="text-ink/70">วัตถุดิบ</span>
                <input
                  type="text"
                  value={newAdjustment.item}
                  onChange={(e) => setNewAdjustment((prev) => ({ ...prev, item: e.target.value }))}
                  className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                  placeholder="เช่น เนื้ออกไก่"
                  list="ingredient-names"
                />
              </label>
              <label className="space-y-1">
                <span className="text-ink/70">จำนวนที่ปรับ</span>
                <input
                  type="number"
                  value={newAdjustment.change}
                  onChange={(e) => setNewAdjustment((prev) => ({ ...prev, change: e.target.value }))}
                  className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                  placeholder="+/-"
                />
              </label>
              <label className="space-y-1">
                <span className="text-ink/70">เหตุผล</span>
                <textarea
                  value={newAdjustment.reason}
                  onChange={(e) => setNewAdjustment((prev) => ({ ...prev, reason: e.target.value }))}
                  className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                  rows={3}
                  placeholder="เช่น ปรับตามใบรับเข้า mock"
                />
              </label>
              {error && <p className="text-sm text-ember-dark" role="alert">{error}</p>}
              <button
                type="button"
                onClick={handleAddAdjustment}
                className="rounded-full bg-ink text-clay px-5 py-3 text-sm font-semibold tracking-wide shadow-panel hover:-translate-y-0.5 transition"
              >
                บันทึกการปรับ (mock)
              </button>
              <button
                type="button"
                onClick={handleExportAdjustments}
                className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition"
              >
                Export log
              </button>
            </div>
          </aside>
        </section>

        <section className="rounded-3xl bg-white/90 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-ink">ประวัติการปรับ stock</h2>
          </div>
          <ul className="space-y-3 text-sm">
            {adjustments.map((log, index) => (
              <li key={`${log.item}-${index}`} className="rounded-2xl border border-ink/10 bg-clay/40 px-4 py-3">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{log.kitchen}</p>
                  <span className="text-xs text-ink/70">{log.timestamp}</span>
                </div>
                <p className="text-sm text-ink mt-1">
                  {log.item} ({log.change > 0 ? "+" : ""}
                  {log.change})
                </p>
                <p className="text-xs text-ink/70">{log.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

    </div>
  );
}
