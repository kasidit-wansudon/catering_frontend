"use client";

import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useState } from "react";
import { NumberInput } from "@/components/ui/NumberInput";
import { CsvImport } from "@/components/ui/CsvImport";
import { updateData, useData } from "@/data/store";
import { downloadCsv, toCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/format";
import { importFactories, mergeBy, numberError } from "@/lib/importers";
import type { FactoryProfile } from "@/data/mock-dashboard";

export default function FactoriesPage() {
  const { factories, orders: procurementOrders, quotes, adjustments: stockAdjustments } = useData();
  const capacityData = factories.map((f) => ({ name: f.name, capacity: f.capacityPerDay }));
  const quoteTimeline = quotes.map((q) => ({ name: q.client, price: q.pricePerHead, meals: q.mealCount }));

  const handleExportFactories = () =>
    downloadCsv(
      "factories.csv",
      toCsv(["name", "location", "capacityPerDay", "activeContracts", "kitchenLead", "status"], factories),
    );

  const [rowError, setRowError] = useState("");
  const [editingFactory, setEditingFactory] = useState<string | null>(null);
  const [editedFactoryData, setEditedFactoryData] = useState<Record<string, Partial<FactoryProfile>>>({});

  const handleEditFactory = (factory: FactoryProfile) => {
    setEditingFactory(factory.name);
    setEditedFactoryData(prev => ({ ...prev, [factory.name]: {} }));
    setRowError("");
  };

  const handleSaveFactory = (factory: FactoryProfile) => {
    const { name } = factory;
    const next = { ...factory, ...editedFactoryData[name] };
    const wrong = numberError({ Capacity: next.capacityPerDay, "Active contract": next.activeContracts });
    if (wrong) return setRowError(wrong);
    setRowError("");
    updateData("factories", (rows) => rows.map((f) => (f.name === name ? { ...f, ...editedFactoryData[name] } : f)));
    setEditingFactory(null);
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-clay/60 via-background to-white text-ink">
      <div className="grain" />
      <div className="page-shell max-w-6xl mx-auto px-6 py-10 space-y-10">
        <header className="space-y-3">
          <p className="uppercase tracking-[0.4em] text-xs text-ink/70 font-code">
            Factory control room
          </p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl text-ink tracking-tight">
                แดชบอร์ดโรงครัวทั้งหมด
              </h1>
              <p className="text-ink/70 max-w-3xl mt-2 text-base sm:text-lg">
                ตรวจสอบกำลังการผลิต สถานะครัว กำหนดการจัดซื้อ และใบเสนอราคาของแต่ละ plant
                (mock data)
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="text-sm rounded-full border border-ink/20 px-4 py-2 hover:bg-ink/5">
                ← หน้าแรก
              </Link>
              <Link
                href="/procurement/new"
                className="rounded-full bg-ink text-clay px-5 py-3 text-sm font-semibold tracking-wide shadow-panel hover:-translate-y-0.5 transition"
              >
                เปิด PO ใหม่
              </Link>
              <Link
                href="/quotes/new"
                className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition"
              >
                สร้างใบเสนอราคา
              </Link>
            </div>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">จำนวนครัว</p>
            <p className="text-3xl font-display">{factories.length} แห่ง</p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">Capacity รวม</p>
            <p className="text-3xl font-display">
              {factories
                .reduce((sum, item) => sum + item.capacityPerDay, 0)
                .toLocaleString()} จาน/วัน
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">Active contract</p>
            <p className="text-3xl font-display">
              {factories.reduce((sum, item) => sum + item.activeContracts, 0)} สัญญา
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">แจ้งเตือน stock</p>
            <p className="text-3xl font-display">{stockAdjustments.length}</p>
            <p className="text-sm text-ink/70 mt-1">mock logs ล่าสุด</p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="rounded-3xl bg-white/85 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                  กำลังการผลิตต่อวัน
                </p>
                <h2 className="font-display text-2xl text-ink">Production capacity (mock)</h2>
              </div>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={capacityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6D0B180" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="capacity" fill="#0F4C3A" radius={[8, 8, 0, 0]} name="จาน/วัน" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-3xl bg-white/85 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-4">
            <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
              Pipeline ใบเสนอราคา
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={quoteTimeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6D0B180" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#D75F4B"
                    strokeWidth={3}
                    name="ราคา/หัว"
                  />
                  <Line
                    type="monotone"
                    dataKey="meals"
                    stroke="#0F4C3A"
                    strokeWidth={3}
                    name="จำนวนหัว"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-white/95 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-5">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                รายการโรงครัว
              </p>
              <h2 className="font-display text-2xl text-ink">Factory roster</h2>
            </div>
            <button onClick={handleExportFactories} className="text-sm font-semibold text-pine hover:text-ink transition">
              Export รายชื่อ
            </button>
            <CsvImport
              title="นำเข้าโรงครัว"
              convert={importFactories}
              onImport={(rows) => updateData("factories", (current) => mergeBy("name", current, rows))}
              className="text-sm font-semibold text-pine hover:text-ink transition"
            />
            <Link href="/kitchens" className="text-sm font-semibold text-pine hover:text-ink transition">
              เพิ่ม/ลบครัว →
            </Link>
          </div>
          {rowError && <p className="text-sm text-ember-dark" role="alert">{rowError}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-ink/70">
                  <th className="pb-3 font-semibold">โรงครัว</th>
                  <th className="pb-3 font-semibold">สถานที่</th>
                  <th className="pb-3 font-semibold text-center">Capacity</th>
                  <th className="pb-3 font-semibold text-center">Active contract</th>
                  <th className="pb-3 font-semibold">Kitchen lead</th>
                  <th className="pb-3 font-semibold text-center">สถานะ</th>
                  <th className="pb-3 font-semibold text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {factories.map((factory) => (
                  <tr
                    key={factory.name}
                    className="border-t border-ink/5 hover:bg-clay/30 transition"
                  >
                    <td className="py-3 font-semibold">{factory.name}</td>
                    <td className="py-3 text-ink/70">{factory.location}</td>
                    <td className="py-3 text-center text-ink font-semibold">
                      {editingFactory === factory.name ? (
                        <NumberInput label={`Capacity ${factory.name}`} value={editedFactoryData[factory.name]?.capacityPerDay ?? factory.capacityPerDay} onChange={(capacityPerDay) => setEditedFactoryData(prev => ({ ...prev, [factory.name]: { ...prev[factory.name], capacityPerDay } }))} className="rounded border px-2 py-1 w-20 text-center" />
                      ) : (
                        factory.capacityPerDay.toLocaleString()
                      )}
                    </td>
                    <td className="py-3 text-center text-ink font-semibold">
                      {editingFactory === factory.name ? (
                        <NumberInput label={`Active contract ${factory.name}`} value={editedFactoryData[factory.name]?.activeContracts ?? factory.activeContracts} onChange={(activeContracts) => setEditedFactoryData(prev => ({ ...prev, [factory.name]: { ...prev[factory.name], activeContracts } }))} className="rounded border px-2 py-1 w-16 text-center" />
                      ) : (
                        factory.activeContracts
                      )}
                    </td>
                    <td className="py-3 text-ink/70">{factory.kitchenLead}</td>
                    <td className="py-3 text-center">
                      <span
                        className={`inline-flex items-center justify-center text-xs font-semibold px-3 py-1 rounded-full ${
                          factory.status === "พร้อมใช้งาน"
                            ? "bg-sage/30 text-pine"
                            : factory.status === "กำลังขยาย"
                            ? "bg-sand/40 text-pine"
                            : "bg-ember/10 text-ember-dark"
                        }`}
                      >
                        {factory.status}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      {editingFactory === factory.name ? (
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => handleSaveFactory(factory)} className="px-3 py-1 rounded bg-pine text-white text-xs">Save</button>
                          <button onClick={() => { setEditingFactory(null); setRowError(""); }} className="px-3 py-1 rounded border text-xs">Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => handleEditFactory(factory)} className="px-3 py-1 rounded border text-xs hover:bg-gray-100">Edit</button>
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
              <h2 className="font-display text-2xl text-ink">PO ล่าสุด</h2>
              <Link href="/procurement" className="text-sm text-pine font-semibold">
                ไปหน้าจัดซื้อ →
              </Link>
            </div>
            <ul className="space-y-3">
              {procurementOrders.map((po) => (
                <li
                  key={po.poNumber}
                  className="rounded-2xl border border-ink/10 bg-clay/40 px-4 py-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{po.poNumber}</p>
                      <p className="text-xs text-ink/70">{po.itemSummary}</p>
                    </div>
                    <span className="text-sm font-semibold">
                      ฿{po.total.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-ink/70 mt-1">Supplier: {po.supplier}</p>
                  <p className="text-sm text-ink mt-1">ETA {formatDateTime(po.eta)} · {po.status}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-ink text-clay shadow-panel p-6 space-y-4">
            <h2 className="font-display text-2xl">Log ปรับ stock (mock)</h2>
            <ul className="space-y-3 text-sm">
              {stockAdjustments.map((log, index) => (
                <li key={`${log.item}-${index}`} className="border border-white/15 rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{log.kitchen}</p>
                    <span className="text-xs text-clay/70">{log.timestamp}</span>
                  </div>
                  <p className="mt-1">
                    {log.item} {log.change > 0 ? "+" : ""}
                    {log.change}
                  </p>
                  <p className="text-xs text-clay/70">{log.reason}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

    </div>
  );
}
