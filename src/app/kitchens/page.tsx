"use client";

import Link from "next/link";
import type { FactoryProfile } from "@/data/mock-dashboard";
import { useState } from "react";
import { NumberInput } from "@/components/ui/NumberInput";
import { CsvImport } from "@/components/ui/CsvImport";
import { updateData, useData } from "@/data/store";
import { downloadCsv, toCsv } from "@/lib/csv";
import { FACTORY_STATUS as statusOptions, importFactories, mergeBy, numberError } from "@/lib/importers";

type DraftKitchen = Omit<FactoryProfile, "capacityPerDay" | "activeContracts"> & {
  capacityPerDay: number | string;
  activeContracts: number | string;
};

export default function KitchensPage() {
  const { factories: kitchenData } = useData();
  const [error, setError] = useState("");
  const [rowError, setRowError] = useState("");
  const [editingKitchen, setEditingKitchen] = useState<string | null>(null);
  const [editedData, setEditedData] = useState<Record<string, Partial<FactoryProfile>>>({});

  const [newKitchen, setNewKitchen] = useState<DraftKitchen>({
    name: "",
    location: "",
    capacityPerDay: "",
    activeContracts: "",
    kitchenLead: "",
    status: "พร้อมใช้งาน",
  });

  const overallCapacity = kitchenData.reduce((sum, k) => sum + k.capacityPerDay, 0);

  const availableKitchens = kitchenData.filter((k) => k.status === "พร้อมใช้งาน").length;

  const handleExport = () =>
    downloadCsv(
      "destination-kitchens.csv",
      toCsv(["name", "location", "capacityPerDay", "activeContracts", "kitchenLead", "status"], kitchenData),
    );

  const handleEdit = (kitchen: FactoryProfile) => {
    setEditingKitchen(kitchen.name);
    setEditedData((prev) => ({ ...prev, [kitchen.name]: {} }));
    setRowError("");
  };

  const handleSave = (kitchen: FactoryProfile) => {
    const { name } = kitchen;
    const next = { ...kitchen, ...editedData[name] };
    const wrong = numberError({ Capacity: next.capacityPerDay, "Active contracts": next.activeContracts });
    if (wrong) return setRowError(wrong);
    setRowError("");
    updateData("factories", (prev) => prev.map((k) => (k.name === name ? { ...k, ...editedData[name] } : k)));
    setEditingKitchen(null);
  };

  const handleDelete = (name: string) => {
    if (confirm(`ต้องการลบครัว "${name}" ใช่หรือไม่?`)) {
      updateData("factories", (prev) => prev.filter((k) => k.name !== name));
    }
  };

  const handleAddKitchen = () => {
    const name = newKitchen.name.trim();
    if (!name || !newKitchen.location.trim()) return setError("กรอกชื่อครัวและสถานที่ก่อน");
    if (kitchenData.some((k) => k.name === name)) return setError("มีครัวชื่อนี้อยู่แล้ว");
    const wrong = numberError({ "Capacity/วัน": Number(newKitchen.capacityPerDay), "Active contracts": Number(newKitchen.activeContracts) });
    if (wrong) return setError(wrong);
    setError("");
    const kitchen: FactoryProfile = {
      name,
      location: newKitchen.location,
      capacityPerDay: Number(newKitchen.capacityPerDay) || 0,
      activeContracts: Number(newKitchen.activeContracts) || 0,
      kitchenLead: newKitchen.kitchenLead || "-",
      status: newKitchen.status as FactoryProfile["status"],
    };
    updateData("factories", (prev) => [kitchen, ...prev]);
    setNewKitchen({
      name: "",
      location: "",
      capacityPerDay: "",
      activeContracts: "",
      kitchenLead: "",
      status: "พร้อมใช้งาน",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-clay/60 via-background to-white text-ink">
      <div className="grain" />
      <div className="page-shell max-w-6xl mx-auto px-6 py-10 space-y-10">
        <header className="space-y-3">
          <p className="uppercase tracking-[0.4em] text-xs text-ink/70 font-code">
            Destination kitchens
          </p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl text-ink tracking-tight">
                จัดการครัวปลายทาง
              </h1>
              <p className="text-ink/70 max-w-3xl mt-2">
                เพิ่ม/แก้ไขครัวปลายทางที่ใช้ในการจัดซื้อ พร้อมดูภาพรวมกำลังการผลิต
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="text-sm rounded-full border border-ink/20 px-4 py-2 hover:bg-ink/5">
                ← หน้าแรก
              </Link>
              <Link href="/procurement" className="text-sm rounded-full border border-ink/20 px-4 py-2 hover:bg-ink/5">
                ← กลับหน้าจัดซื้อ
              </Link>
              <button
                className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition"
                onClick={handleExport}
              >
                Export รายชื่อ
              </button>
              <CsvImport
                title="นำเข้าครัวปลายทาง"
                convert={importFactories}
                onImport={(rows) => updateData("factories", (current) => mergeBy("name", current, rows))}
                className="rounded-full bg-ink text-clay px-5 py-3 text-sm font-semibold tracking-wide shadow-panel hover:-translate-y-0.5 transition"
              />
            </div>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">จำนวนครัว</p>
            <p className="text-3xl font-display">{kitchenData.length} แห่ง</p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">พร้อมใช้งาน</p>
            <p className="text-3xl font-display">{availableKitchens}</p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">Capacity รวม</p>
            <p className="text-3xl font-display">
              {overallCapacity.toLocaleString()} จาน/วัน
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">Active contracts</p>
            <p className="text-3xl font-display">
              {kitchenData.reduce((sum, item) => sum + item.activeContracts, 0)}
            </p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl bg-white/95 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                  รายชื่อครัวปลายทาง
                </p>
                <h2 className="font-display text-2xl text-ink">Destination roster</h2>
              </div>
            </div>
            {rowError && <p className="text-sm text-ember-dark" role="alert">{rowError}</p>}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="text-ink/70">
                    <th className="pb-3 font-semibold">ครัว</th>
                    <th className="pb-3 font-semibold">สถานที่</th>
                    <th className="pb-3 font-semibold text-center">Capacity</th>
                    <th className="pb-3 font-semibold text-center">Active contracts</th>
                    <th className="pb-3 font-semibold">Kitchen lead</th>
                    <th className="pb-3 font-semibold text-center">สถานะ</th>
                    <th className="pb-3 font-semibold text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {kitchenData.map((kitchen) => (
                    <tr key={kitchen.name} className="border-t border-ink/5 hover:bg-clay/30 transition">
                      <td className="py-3 font-semibold">{kitchen.name}</td>
                      <td className="py-3 text-ink/70">{kitchen.location}</td>
                      <td className="py-3 text-center text-ink font-semibold">
                        {editingKitchen === kitchen.name ? (
                          <NumberInput
                            label={`Capacity ${kitchen.name}`}
                            value={editedData[kitchen.name]?.capacityPerDay ?? kitchen.capacityPerDay}
                            onChange={(capacityPerDay) =>
                              setEditedData((prev) => ({
                                ...prev,
                                [kitchen.name]: {
                                  ...prev[kitchen.name],
                                  capacityPerDay,
                                },
                              }))
                            }
                            className="rounded border px-1 py-1 w-20 text-center"
                          />
                        ) : (
                          kitchen.capacityPerDay.toLocaleString()
                        )}
                      </td>
                      <td className="py-3 text-center text-ink font-semibold">
                        {editingKitchen === kitchen.name ? (
                          <NumberInput
                            label={`Active contracts ${kitchen.name}`}
                            value={editedData[kitchen.name]?.activeContracts ?? kitchen.activeContracts}
                            onChange={(activeContracts) =>
                              setEditedData((prev) => ({
                                ...prev,
                                [kitchen.name]: {
                                  ...prev[kitchen.name],
                                  activeContracts,
                                },
                              }))
                            }
                            className="rounded border px-1 py-1 w-14 text-center"
                          />
                        ) : (
                          kitchen.activeContracts
                        )}
                      </td>
                      <td className="py-3 text-ink/70">
                        {editingKitchen === kitchen.name ? (
                          <input
                            type="text"
                            aria-label={`Kitchen lead ${kitchen.name}`}
                            value={editedData[kitchen.name]?.kitchenLead ?? kitchen.kitchenLead}
                            onChange={(e) =>
                              setEditedData((prev) => ({
                                ...prev,
                                [kitchen.name]: {
                                  ...prev[kitchen.name],
                                  kitchenLead: e.target.value,
                                },
                              }))
                            }
                            className="rounded border px-2 py-1 w-full"
                          />
                        ) : (
                          kitchen.kitchenLead
                        )}
                      </td>
                      <td className="py-3 text-center">
                        {editingKitchen === kitchen.name ? (
                          <select
                            aria-label={`สถานะ ${kitchen.name}`}
                            value={editedData[kitchen.name]?.status ?? kitchen.status}
                            onChange={(e) =>
                              setEditedData((prev) => ({
                                ...prev,
                                [kitchen.name]: {
                                  ...prev[kitchen.name],
                                  status: e.target.value as FactoryProfile["status"],
                                },
                              }))
                            }
                            className="rounded border px-2 py-1 text-sm"
                          >
                            {statusOptions.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-flex items-center justify-center text-xs font-semibold px-3 py-1 rounded-full ${
                              kitchen.status === "พร้อมใช้งาน"
                                ? "bg-sage/30 text-pine"
                                : kitchen.status === "กำลังขยาย"
                                ? "bg-sand/40 text-pine"
                                : "bg-ember/10 text-ember-dark"
                            }`}
                          >
                            {kitchen.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-center">
                        {editingKitchen === kitchen.name ? (
                          <div className="flex gap-2 justify-center">
                            <button
                              onClick={() => handleSave(kitchen)}
                              className="px-2 py-1 rounded bg-pine text-white text-xs"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => { setEditingKitchen(null); setRowError(""); }}
                              className="px-2 py-1 rounded border text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-2 justify-center">
                            <button
                              onClick={() => handleEdit(kitchen)}
                              className="px-3 py-1 rounded-full border border-ink/20 hover:bg-ink/5 text-xs"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(kitchen.name)}
                              className="px-3 py-1 rounded-full border border-ember/20 text-ember-dark hover:bg-ember/5 text-xs"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="rounded-3xl bg-white/95 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-4">
            <h2 className="font-display text-xl">เพิ่มครัวปลายทาง</h2>
            <div className="grid gap-3 text-sm">
              <label className="space-y-1">
                <span className="text-ink/70">ชื่อครัว</span>
                <input
                  type="text"
                  value={newKitchen.name}
                  onChange={(e) => setNewKitchen((prev) => ({ ...prev, name: e.target.value }))}
                  className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                  placeholder="เช่น ครัวอีสเทิร์นซีบอร์ด"
                />
              </label>
              <label className="space-y-1">
                <span className="text-ink/70">สถานที่</span>
                <input
                  type="text"
                  value={newKitchen.location}
                  onChange={(e) => setNewKitchen((prev) => ({ ...prev, location: e.target.value }))}
                  className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                  placeholder="นิคมฯ ..."
                />
              </label>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-ink/70">Capacity/วัน</span>
                  <input
                    type="number"
                    value={newKitchen.capacityPerDay}
                    onChange={(e) => setNewKitchen((prev) => ({ ...prev, capacityPerDay: e.target.value }))}
                    className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-ink/70">Active contracts</span>
                  <input
                    type="number"
                    value={newKitchen.activeContracts}
                    onChange={(e) =>
                      setNewKitchen((prev) => ({ ...prev, activeContracts: e.target.value }))
                    }
                    className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                  />
                </label>
              </div>
              <label className="space-y-1">
                <span className="text-ink/70">Kitchen lead</span>
                <input
                  type="text"
                  value={newKitchen.kitchenLead}
                  onChange={(e) => setNewKitchen((prev) => ({ ...prev, kitchenLead: e.target.value }))}
                  className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                />
              </label>
              <label className="space-y-1">
                <span className="text-ink/70">สถานะ</span>
                <select
                  value={newKitchen.status}
                  onChange={(e) => setNewKitchen((prev) => ({ ...prev, status: e.target.value as FactoryProfile["status"] }))}
                  className="rounded-2xl border border-ink/10 px-4 py-2 w-full"
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={handleAddKitchen}
                className="rounded-full bg-ink text-clay px-5 py-3 text-sm font-semibold tracking-wide shadow-panel hover:-translate-y-0.5 transition"
              >
                + เพิ่มครัวเข้ารายการ
              </button>
              {error && <p className="text-sm text-ember-dark" role="alert">{error}</p>}
              <p className="text-xs text-ink/70">* ข้อมูล mock เก็บไว้ในเบราว์เซอร์นี้เท่านั้น</p>
            </div>
          </aside>
        </section>
      </div>

    </div>
  );
}
