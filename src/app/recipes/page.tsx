"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  mealShare,
  recipeSchedules,
  type Recipe,
} from "@/data/mock-dashboard";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SortableTable, Column } from "@/components/ui/SortableTable";
import { DetailDrawer } from "@/components/ui/DetailDrawer";
import { NumberInput } from "@/components/ui/NumberInput";
import { CsvImport } from "@/components/ui/CsvImport";
import { updateData, useData } from "@/data/store";
import { downloadCsv, toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import { importRecipes, mergeBy, numberError } from "@/lib/importers";

type RecipeRow = Recipe;
type ScheduleRow = (typeof recipeSchedules)[number];

export default function RecipesPage() {
  const { recipes, stock } = useData();
  const factorySummary = recipes.reduce<Record<string, number>>((acc, recipe) => {
    acc[recipe.factory] = (acc[recipe.factory] || 0) + recipe.portions;
    return acc;
  }, {});
  const stockRisk = stock.filter((item) => item.coverageDays < 3);
  const categoryOptions = ["ทั้งหมด", ...new Set(recipes.map((recipe) => recipe.category))];
  const factoryOptions = ["ทั้งหมด", ...new Set(recipes.map((recipe) => recipe.factory))];
  const [categoryFilter, setCategoryFilter] = useState("ทั้งหมด");
  const [factoryFilter, setFactoryFilter] = useState("ทั้งหมด");
  const [searchTerm, setSearchTerm] = useState("");
  const [rowError, setRowError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedData, setEditedData] = useState<Record<string, Partial<RecipeRow>>>({});

  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      const categoryOk =
        categoryFilter === "ทั้งหมด" || recipe.category === categoryFilter;
      const factoryOk =
        factoryFilter === "ทั้งหมด" || recipe.factory === factoryFilter;
      const searchOk =
        searchTerm === "" || recipe.name.toLowerCase().includes(searchTerm.toLowerCase());
      return categoryOk && factoryOk && searchOk;
    });
  }, [recipes, categoryFilter, factoryFilter, searchTerm]);

  const handleEdit = (row: RecipeRow) => {
    setEditingId(row.name);
    setEditedData(prev => ({ ...prev, [row.name]: {} }));
    setRowError("");
  };

  const handleSave = (row: RecipeRow) => {
    const { name } = row;
    const next = { ...row, ...editedData[name] };
    const wrong = numberError({ "ต้นทุน/จาน": next.costPerPlate, Margin: next.margin });
    if (wrong) return setRowError(wrong);
    setRowError("");
    updateData("recipes", (rows) => rows.map((r) => (r.name === name ? { ...r, ...editedData[name] } : r)));
    setEditingId(null);
  };

  const handleExportRecipes = () =>
    downloadCsv("recipes.csv", toCsv(["name", "category", "factory", "portions", "costPerPlate", "margin"], recipes));

  const recipeColumns: Column<RecipeRow>[] = [
      {
        key: "name",
        label: "สูตรอาหาร",
        render: (row) => (
          <div>
            <p className="font-semibold text-ink">{row.name}</p>
            <p className="text-xs text-ink/70">{row.category}</p>
          </div>
        ),
      },
      {
        key: "factory",
        label: "โรงครัว",
        sortable: true,
      },
      {
        key: "portions",
        label: "จาน/วัน",
        align: "center",
        sortable: true,
        render: (row) => row.portions.toLocaleString(),
      },
      {
        key: "costPerPlate",
        label: "ต้นทุน/จาน",
        align: "center",
        sortable: true,
        render: (row) => {
          if (editingId === row.name) {
            return <NumberInput label={`ต้นทุน/จาน ${row.name}`} value={editedData[row.name]?.costPerPlate ?? row.costPerPlate} onChange={(costPerPlate) => setEditedData(prev => ({ ...prev, [row.name]: { ...prev[row.name], costPerPlate } }))} className="rounded border px-2 py-1 w-20" />;
          } else {
            return `฿${row.costPerPlate.toFixed(2)}`;
          }
        },
      },
      {
        key: "margin",
        label: "Margin",
        align: "center",
        sortable: true,
        render: (row) => {
          if (editingId === row.name) {
            return <NumberInput label={`Margin ${row.name}`} value={editedData[row.name]?.margin ?? row.margin} onChange={(margin) => setEditedData(prev => ({ ...prev, [row.name]: { ...prev[row.name], margin } }))} className="rounded border px-2 py-1 w-16" />;
          } else {
            return (
              <span
                className={`inline-flex items-center justify-center text-xs font-semibold px-3 py-1 rounded-full ${
                  row.margin >= 20 ? "bg-sage/30 text-pine" : "bg-ember/10 text-ember-dark"
                }`}
              >
                {row.margin}%
              </span>
            );
          }
        },
      },
      {
        key: "actions",
        label: "Actions",
        align: "center",
        render: (row) => {
          if (editingId === row.name) {
            return (
              <div className="flex gap-2 justify-center">
                <button onClick={(e) => { e.stopPropagation(); handleSave(row); }} className="px-3 py-1 rounded-full bg-pine text-clay">
                  Save
                </button>
                <button onClick={(e) => { e.stopPropagation(); setEditingId(null); setRowError(""); }} className="px-3 py-1 rounded-full border border-ink/20">
                  Cancel
                </button>
              </div>
            );
          } else {
            return (
              <div className="flex gap-2 justify-center">
                <button onClick={(e) => { e.stopPropagation(); handleEdit(row); }} className="px-3 py-1 rounded-full border border-ink/20 hover:bg-ink/5">
                  Edit
                </button>
                <button onClick={(e) => { e.stopPropagation(); downloadCsv(`${row.name}.csv`, toCsv(["name", "quantity", "uom"], row.ingredients)); }} className="px-3 py-1 rounded-full border border-ink/20 hover:bg-ink/5">
                  Export
                </button>
              </div>
            );
          }
        },
      },
    ];
  const [selected, setSelected] = useState({ name: "", at: 0 });
  const selectedRecipe = filteredRecipes.find((r) => r.name === selected.name) ?? filteredRecipes[0] ?? null;

  const [scheduleFactory, setScheduleFactory] = useState("ทั้งหมด");
  const filteredSchedule = useMemo(() => {
    return recipeSchedules.filter((entry) => {
      return scheduleFactory === "ทั้งหมด" || entry.factory === scheduleFactory;
    });
  }, [scheduleFactory]);

  const scheduleColumns = useMemo<Column<ScheduleRow>[]>(
    () => [
      {
        key: "date",
        label: "วันที่",
        sortable: true,
        render: (row) => formatDate(row.date),
      },
      {
        key: "factory",
        label: "โรงครัว",
        sortable: true,
      },
      {
        key: "client",
        label: "ลูกค้า",
      },
      {
        key: "meal",
        label: "มื้อ",
        align: "center",
      },
      {
        key: "recipe",
        label: "สูตร",
      },
      {
        key: "portions",
        label: "จำนวนหัว",
        align: "center",
        sortable: true,
        render: (row) => row.portions.toLocaleString(),
      },
    ],
    [],
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-clay/60 via-background to-white text-ink">
      <div className="grain" />
      <div className="page-shell max-w-6xl mx-auto px-6 py-10 space-y-10">
        <header className="space-y-3">
          <p className="uppercase tracking-[0.4em] text-xs text-ink/70 font-code">
            Recipe console
          </p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl text-ink tracking-tight">
                จัดการสูตรอาหาร
              </h1>
              <p className="text-ink/70 max-w-3xl mt-2 text-base sm:text-lg">
                ปรับสูตร/สูตรย่อย คุมต้นทุนต่อจาน พร้อมข้อมูลคงเหลือวัตถุดิบเสี่ยง
                ก่อนส่งแผนผลิตจริง
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="text-sm rounded-full border border-ink/20 px-4 py-2 hover:bg-ink/5">
                ← หน้าแรก
              </Link>
              <Link
                href="/recipes/new"
                className="rounded-full bg-ink text-clay px-5 py-3 text-sm font-semibold tracking-wide shadow-panel hover:-translate-y-0.5 transition"
              >
                + เพิ่มสูตรใหม่
              </Link>
              <button onClick={handleExportRecipes} className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition">
                Export สูตร (.csv)
              </button>
              <CsvImport
                title="นำเข้าสูตร"
                convert={importRecipes}
                onImport={(rows) => updateData("recipes", (current) => mergeBy("name", current, rows, { ingredients: [] }))}
                className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition"
              />
            </div>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">สูตรที่ดูแล</p>
            <p className="text-3xl font-display">{recipes.length}</p>
            <p className="text-sm text-ink/70 mt-1">แสดงข้อมูล mock</p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">portion รวม</p>
            <p className="text-3xl font-display">
              {recipes.reduce((sum, item) => sum + item.portions, 0).toLocaleString()} จาน/วัน
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">Margin เฉลี่ย</p>
            <p className="text-3xl font-display">
              {(
                recipes.reduce((sum, item) => sum + item.margin, 0) / (recipes.length || 1)
              ).toFixed(1)}%
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-white/60 shadow-panel p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/70">วัตถุดิบเสี่ยง</p>
            <p className="text-3xl font-display">{stockRisk.length}</p>
            <p className="text-sm text-ink/70 mt-1">คงเหลือน้อยกว่า 3 วัน</p>
          </div>
        </section>

        <section className="rounded-3xl bg-white/90 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                สรุป portion ต่อโรงครัว
              </p>
              <h2 className="font-display text-2xl text-ink">Factory load overview</h2>
            </div>
            <span className="text-xs text-ink/70">mock data</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={Object.entries(factorySummary).map(([factory, portions]) => ({
                  factory,
                  portions,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E6D0B180" />
                <XAxis dataKey="factory" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="portions" fill="#0F4C3A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-3xl bg-white/95 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-5">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                รายการสูตร
              </p>
              <h2 className="font-display text-2xl text-ink">Recipe list</h2>
            </div>
            <div className="flex flex-wrap gap-3 text-sm">
              <label className="flex items-center gap-2">
                <span className="text-ink/70">ค้นหา</span>
                <input
                  type="text"
                  placeholder="ชื่อสูตร..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="rounded-full border border-ink/20 px-3 py-1"
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="text-ink/70">หมวดอาหาร</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-full border border-ink/20 px-3 py-1"
                >
                  {categoryOptions.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-ink/70">โรงครัว</span>
                <select
                  value={factoryFilter}
                  onChange={(e) => setFactoryFilter(e.target.value)}
                  className="rounded-full border border-ink/20 px-3 py-1"
                >
                  {factoryOptions.map((factory) => (
                    <option key={factory}>{factory}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          {(searchTerm !== "" || categoryFilter !== "ทั้งหมด" || factoryFilter !== "ทั้งหมด") && (
            <p className="text-xs text-ink/70">
              กำลังกรอง: ค้นหา = {searchTerm || "*"} · หมวด = {categoryFilter} · โรงครัว = {factoryFilter}
            </p>
          )}
          {rowError && <p className="text-sm text-ember-dark" role="alert">{rowError}</p>}
          <div className="overflow-x-auto">
            <SortableTable
              columns={recipeColumns}
              data={filteredRecipes}
              rowKey={(row) => row.name}
              defaultSort={{ key: "portions", direction: "desc" }}
              onRowClick={(row) => setSelected({ name: row.name, at: Date.now() })}
            />
          </div>
        </section>

        {selectedRecipe && (
          <section className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
            <DetailDrawer
              title="วัตถุดิบสำหรับสูตร"
              subtitle={selectedRecipe.name}
              opened={selected.at}
              actions={<Link href="/procurement" className="text-sm text-pine font-semibold">สร้าง PO →</Link>}
            >
              {selectedRecipe.description && (
                <p className="text-sm text-ink/80 whitespace-pre-wrap">{selectedRecipe.description}</p>
              )}
              <ul className="space-y-3">
                {selectedRecipe.ingredients.length === 0 && (
                  <li className="text-sm text-ink/70">ยังไม่มีรายการวัตถุดิบ</li>
                )}
                {selectedRecipe.ingredients.map((item) => (
                  <li
                    key={item.name}
                    className="flex items-center justify-between rounded-2xl border border-ink/10 bg-clay/40 px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-ink">{item.name}</p>
                      <p className="text-xs text-ink/70">{selectedRecipe.factory}</p>
                    </div>
                    <p className="text-sm font-semibold text-ink">
                      {item.quantity} {item.uom}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-ink/70">
                ข้อมูลนี้ช่วยให้คำนวณความต้องการวัตถุดิบต่อสูตรก่อนสร้าง PO หรือวางแผน stock
              </p>
            </DetailDrawer>
            <div className="rounded-3xl bg-white/90 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-3">
              <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                ปฏิทินเมนู (mock)
              </p>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-ink/70">โรงครัว</span>
                <select
                  aria-label="โรงครัวในปฏิทินเมนู"
                  value={scheduleFactory}
                  onChange={(e) => setScheduleFactory(e.target.value)}
                  className="rounded-full border border-ink/20 px-3 py-1"
                >
                  {factoryOptions.map((factory) => (
                    <option key={factory}>{factory}</option>
                  ))}
                </select>
              </div>
              <div className="overflow-x-auto">
                <SortableTable
                  columns={scheduleColumns}
                  data={filteredSchedule}
                  rowKey={(row) => `${row.date}-${row.factory}-${row.recipe}-${row.meal}`}
                  defaultSort={{ key: "date", direction: "asc" }}
                />
              </div>
            </div>
          </section>
        )}

        <section className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <div className="rounded-3xl bg-white/90 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">สรุปวัตถุดิบเสี่ยง</h2>
              <Link href="/procurement" className="text-sm text-pine font-semibold">
                ดูจัดซื้อ →
              </Link>
            </div>
            <ul className="space-y-3">
              {stockRisk.map((item) => (
                <li
                  key={item.ingredient}
                  className="flex items-center justify-between rounded-2xl border border-ink/10 bg-clay/40 px-4 py-3"
                >
                  <div>
                    <p className="font-semibold">{item.ingredient}</p>
                    <p className="text-xs text-ink/70">คงเหลือ {item.onHand} {item.uom}</p>
                  </div>
                  <span className="text-sm font-semibold text-ember-dark">
                    {item.coverageDays.toFixed(1)} วัน
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-ink text-clay shadow-panel p-6 space-y-4">
            <h2 className="font-display text-2xl">โครงสร้างเมนู mock</h2>
            <p className="text-clay/80 text-sm">
              ข้อมูลเมนูแบ่งสัดส่วนตามมื้ออาหาร เพื่อเตรียมส่งต่อไปยังระบบแผนผลิต
            </p>
            <div className="grid gap-3">
              {mealShare.map((slice) => (
                <div key={slice.label} className="space-y-1">
                  <div className="flex justify-between text-xs uppercase tracking-[0.3em]">
                    <span>{slice.label}</span>
                    <span>{slice.value}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${slice.value}%`,
                        background: slice.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

    </div>
  );
}
