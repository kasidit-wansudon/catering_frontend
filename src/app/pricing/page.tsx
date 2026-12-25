"use client";

import {
  ingredientPriceTrend,
  type PriceBookEntry,
} from "@/data/mock-dashboard";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Link from "next/link";
import { useState } from "react";
import { NumberInput } from "@/components/ui/NumberInput";
import { CsvImport } from "@/components/ui/CsvImport";
import { updateData, useData } from "@/data/store";
import { downloadCsv, toCsv } from "@/lib/csv";
import { importPriceBook, mergeBy, numberError } from "@/lib/importers";

export default function PricingPage() {
  const { priceBook, recipes, stock } = useData();
  const costLeaders = [...recipes].sort((a, b) => a.costPerPlate - b.costPerPlate).slice(0, 3);
  const riskyItems = stock.filter((item) => item.coverageDays < 3);

  const handleExportPriceBook = () =>
    downloadCsv(
      "price_book.csv",
      toCsv(["ingredient", "category", "avgCost", "lastWeekCost", "recommendedPrice", "variance"], priceBook),
    );

  const [rowError, setRowError] = useState("");
  const [editingPricing, setEditingPricing] = useState<string | null>(null);
  const [editedPricingData, setEditedPricingData] = useState<Record<string, Partial<PriceBookEntry>>>({});

  const handleEditPricing = (item: PriceBookEntry) => {
    setEditingPricing(item.ingredient);
    setEditedPricingData(prev => ({ ...prev, [item.ingredient]: {} }));
    setRowError("");
  };

  const handleSavePricing = (item: PriceBookEntry) => {
    const { ingredient } = item;
    const wrong = numberError({ "ราคาขายแนะนำ": { ...item, ...editedPricingData[ingredient] }.recommendedPrice });
    if (wrong) return setRowError(wrong);
    setRowError("");
    updateData("priceBook", (rows) => rows.map((r) => (r.ingredient === ingredient ? { ...r, ...editedPricingData[ingredient] } : r)));
    setEditingPricing(null);
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-clay/50 via-background to-white text-ink">
      <div className="grain" />
      <div className="page-shell max-w-5xl mx-auto px-6 py-10 space-y-10">
        <header className="space-y-3">
          <p className="uppercase tracking-[0.4em] text-xs text-ink/70 font-code">
            Pricing intelligence
          </p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl text-ink tracking-tight">
                ราคาและต้นทุนวัตถุดิบ
              </h1>
              <p className="text-ink/70 max-w-3xl mt-2 text-base sm:text-lg">
                Monitor price book, ต้นทุนเฉลี่ย, ความผันผวนวัตถุดิบ เพื่อตั้งราคาต่อหัว
                และพยากรณ์ margin (mock data)
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="text-sm rounded-full border border-ink/20 px-4 py-2 hover:bg-ink/5">
                ← หน้าแรก
              </Link>
              <button
                onClick={() => {
                  if (!priceBook[0]) return;
                  handleEditPricing(priceBook[0]);
                  document.getElementById("price-book")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="rounded-full bg-ink text-clay px-5 py-3 text-sm font-semibold tracking-wide shadow-panel hover:-translate-y-0.5 transition"
              >
                + ปรับราคาแนะนำ
              </button>
              <button onClick={handleExportPriceBook} className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition">
                Export price book
              </button>
              <CsvImport
                title="นำเข้า price book"
                convert={importPriceBook}
                onImport={(rows) => updateData("priceBook", (current) => mergeBy("ingredient", current, rows))}
                className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition"
              />
            </div>
          </div>
        </header>

        <section className="rounded-3xl bg-white/85 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                กราฟต้นทุนวัตถุดิบหลัก
              </p>
              <h2 className="font-display text-2xl text-ink">Chicken · Holy Basil · Coconut</h2>
            </div>
            <span className="text-xs text-ink/70">mock trend</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ingredientPriceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6D0B180" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="chicken" name="ไก่" stroke="#0F4C3A" fill="#0F4C3A40" />
                <Area type="monotone" dataKey="basil" name="กะเพรา" stroke="#D75F4B" fill="#D75F4B30" />
                <Area type="monotone" dataKey="coconut" name="กะทิ" stroke="#94b49f" fill="#94b49f30" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section id="price-book" className="rounded-3xl bg-white/95 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                Price book
              </p>
              <h2 className="font-display text-2xl text-ink">รายการราคาวัตถุดิบตัวอย่าง</h2>
            </div>
          </div>
          {rowError && <p className="text-sm text-ember-dark" role="alert">{rowError}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-ink/70">
                  <th className="pb-3 font-semibold">วัตถุดิบ</th>
                  <th className="pb-3 font-semibold">หมวด</th>
                  <th className="pb-3 font-semibold text-center">ราคาเฉลี่ย</th>
                  <th className="pb-3 font-semibold text-center">สัปดาห์ก่อน</th>
                  <th className="pb-3 font-semibold text-center">ราคาขายแนะนำ</th>
                  <th className="pb-3 font-semibold text-center">Δ</th>
                  <th className="pb-3 font-semibold text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {priceBook.map((item) => (
                  <tr key={item.ingredient} className="border-t border-ink/5 hover:bg-clay/30 transition">
                    <td className="py-3 font-semibold text-ink">{item.ingredient}</td>
                    <td className="py-3 text-ink/70">{item.category}</td>
                    <td className="py-3 text-center text-ink font-semibold">฿{item.avgCost}</td>
                    <td className="py-3 text-center text-ink/70">฿{item.lastWeekCost}</td>
                    <td className="py-3 text-center text-ink font-semibold">
                      {editingPricing === item.ingredient ? (
                        <NumberInput label={`ราคาขายแนะนำ ${item.ingredient}`} value={editedPricingData[item.ingredient]?.recommendedPrice ?? item.recommendedPrice} onChange={(recommendedPrice) => setEditedPricingData(prev => ({ ...prev, [item.ingredient]: { ...prev[item.ingredient], recommendedPrice } }))} className="rounded border px-2 py-1 w-20 text-center" />
                      ) : (
                        `฿${item.recommendedPrice}`
                      )}
                    </td>
                    <td className="py-3 text-center text-sm">
                      <span
                        className={`px-3 py-1 rounded-full font-semibold ${
                          item.variance < 0 ? "bg-sage/30 text-pine" : "bg-ember/10 text-ember-dark"
                        }`}
                      >
                        {item.variance > 0 ? "+" : ""}
                        {item.variance}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      {editingPricing === item.ingredient ? (
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => handleSavePricing(item)} className="px-3 py-1 rounded bg-pine text-white text-xs">Save</button>
                          <button onClick={() => { setEditingPricing(null); setRowError(""); }} className="px-3 py-1 rounded border text-xs">Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => handleEditPricing(item)} className="px-3 py-1 rounded border text-xs hover:bg-gray-100">Edit</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-white/90 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">สูตรต้นทุนต่ำสุด</h2>
              <span className="text-xs text-ink/70">mock insight</span>
            </div>
            <ul className="space-y-3 text-sm">
              {costLeaders.map((recipe) => (
                <li key={recipe.name} className="rounded-2xl border border-ink/10 bg-clay/40 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{recipe.name}</p>
                      <p className="text-xs text-ink/70">{recipe.factory}</p>
                    </div>
                    <span className="text-sm font-semibold">฿{recipe.costPerPlate.toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-ink/70">{recipe.category}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-ink text-clay shadow-panel p-6 space-y-4">
            <h2 className="font-display text-2xl">วัตถุดิบเสี่ยงต่ำกว่า 3 วัน</h2>
            <ul className="space-y-3 text-sm">
              {riskyItems.map((item) => (
                <li key={item.ingredient} className="border border-white/15 rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{item.ingredient}</p>
                    <span className="text-xs text-clay/70">{item.coverageDays.toFixed(1)} วัน</span>
                  </div>
                  <p className="text-xs text-clay/70">คงเหลือ {item.onHand} {item.uom}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

    </div>
  );
}
