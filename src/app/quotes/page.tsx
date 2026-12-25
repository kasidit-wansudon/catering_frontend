"use client";

import Link from "next/link";
import type { QuoteRecord } from "@/data/mock-dashboard";
import { useMemo, useState } from "react";
import { SortableTable, Column } from "@/components/ui/SortableTable";
import { DetailDrawer } from "@/components/ui/DetailDrawer";
import { NumberInput } from "@/components/ui/NumberInput";
import { CsvImport } from "@/components/ui/CsvImport";
import { updateData, useData } from "@/data/store";
import { downloadCsv, toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import { importQuotes, mergeBy, numberError } from "@/lib/importers";

const statusClass = (status: string) => {
  if (status === "อนุมัติ") return "bg-sage/30 text-pine";
  if (status === "ส่งแล้ว") return "bg-sand/40 text-pine";
  return "bg-ink/10 text-ink";
};

const statusOptions = ["ทั้งหมด", "ร่าง", "ส่งแล้ว", "อนุมัติ"];

export default function QuotesPage() {
  const { quotes } = useData();
  const plantOptions = ["ทั้งหมด", ...new Set(quotes.map((quote) => quote.plant))];

  const handleExportQuotes = () =>
    downloadCsv(
      "quotes.csv",
      toCsv(["id", "client", "plant", "mealCount", "pricePerHead", "status", "effectiveDate", "note"], quotes),
    );

  const [rowError, setRowError] = useState("");
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [editedQuoteData, setEditedQuoteData] = useState<Record<string, Partial<QuoteRecord>>>({});

  const handleEditQuote = (quote: QuoteRecord) => {
    setEditingQuoteId(quote.id);
    setEditedQuoteData(prev => ({ ...prev, [quote.id]: {} }));
    setRowError("");
  };

  const handleSaveQuote = (quote: QuoteRecord) => {
    const { id } = quote;
    const wrong = numberError({ "ราคา/หัว": { ...quote, ...editedQuoteData[id] }.pricePerHead });
    if (wrong) return setRowError(wrong);
    setRowError("");
    updateData("quotes", (rows) => rows.map((q) => (q.id === id ? { ...q, ...editedQuoteData[id] } : q)));
    setEditingQuoteId(null);
  };
  const [statusFilter, setStatusFilter] = useState("ทั้งหมด");
  const [plantFilter, setPlantFilter] = useState("ทั้งหมด");
  const [searchTerm, setSearchTerm] = useState("");
  const [selected, setSelected] = useState({ id: "", at: 0 });
  const selectedQuote = quotes.find((q) => q.id === selected.id);

  const columns: Column<QuoteRecord>[] = [
      {
        key: "id",
        label: "รหัส",
        sortable: true,
      },
      {
        key: "client",
        label: "ลูกค้า",
        render: (row) => (
          <div>
            <p className="font-semibold text-ink">{row.client}</p>
            <p className="text-xs text-ink/70">{row.note}</p>
          </div>
        ),
      },
      {
        key: "plant",
        label: "โรงครัว",
        sortable: true,
      },
      {
        key: "mealCount",
        label: "จำนวนหัว",
        align: "center",
        sortable: true,
        render: (row) => row.mealCount.toLocaleString(),
      },
      {
        key: "pricePerHead",
        label: "ราคา/หัว",
        align: "center",
        sortable: true,
        render: (row) => {
          if (editingQuoteId === row.id) {
            return <NumberInput label={`ราคา/หัว ${row.id}`} value={editedQuoteData[row.id]?.pricePerHead ?? row.pricePerHead} onChange={(pricePerHead) => setEditedQuoteData(prev => ({ ...prev, [row.id]: { ...prev[row.id], pricePerHead } }))} className="rounded border px-2 py-1 w-20 text-center" />;
          } else {
            return `฿${row.pricePerHead}`;
          }
        },
      },
      {
        key: "status",
        label: "สถานะ",
        align: "center",
        render: (row) => (
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusClass(row.status)}`}>
            {row.status}
          </span>
        ),
      },
      {
        key: "effectiveDate",
        label: "Effective date",
        sortable: true,
        render: (row) => formatDate(row.effectiveDate),
      },
      {
        key: "actions",
        label: "Actions",
        align: "center",
        render: (row) => (
          editingQuoteId === row.id ? (
            <div className="flex gap-2 justify-center">
              <button onClick={(e) => { e.stopPropagation(); handleSaveQuote(row); }} className="px-3 py-1 rounded bg-pine text-white text-xs">Save</button>
              <button onClick={(e) => { e.stopPropagation(); setEditingQuoteId(null); setRowError(""); }} className="px-3 py-1 rounded border text-xs">Cancel</button>
            </div>
          ) : (
            <button onClick={(e) => { e.stopPropagation(); handleEditQuote(row); }} className="px-3 py-1 rounded border text-xs hover:bg-gray-100">Edit</button>
          )
        ),
      },
    ];

  const filteredQuotes = useMemo(() => {
    return quotes.filter((quote) => {
      const statusOk =
        statusFilter === "ทั้งหมด" || quote.status === statusFilter;
      const plantOk = plantFilter === "ทั้งหมด" || quote.plant === plantFilter;
      const searchOk =
        `${quote.id} ${quote.client}`.toLowerCase().includes(searchTerm.toLowerCase());
      return statusOk && plantOk && searchOk;
    });
  }, [quotes, statusFilter, plantFilter, searchTerm]);

  return (
      <div className="min-h-screen bg-gradient-to-b from-clay/40 via-background to-white text-ink">
      <div className="grain" />
      <div className="page-shell max-w-5xl mx-auto px-6 py-10 space-y-10">
        <header className="space-y-3">
          <p className="uppercase tracking-[0.4em] text-xs text-ink/70 font-code">
            Quote pipeline
          </p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl text-ink tracking-tight">
                ใบเสนอราคาลูกค้าโรงงาน
              </h1>
              <p className="text-ink/70 max-w-3xl mt-2 text-base sm:text-lg">
                ติดตามสถานะใบเสนอราคา ราคา/หัว จำนวนหัว และ plant ที่รองรับ (mock data)
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="text-sm rounded-full border border-ink/20 px-4 py-2 hover:bg-ink/5">
                ← หน้าแรก
              </Link>
              <Link
                href="/quotes/new"
                className="rounded-full bg-ink text-clay px-5 py-3 text-sm font-semibold tracking-wide shadow-panel hover:-translate-y-0.5 transition"
              >
                + สร้างใบเสนอราคา
              </Link>
              <button onClick={handleExportQuotes} className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold tracking-wide text-ink hover:bg-ink/5 transition">
                Export pipeline
              </button>
            </div>
          </div>
        </header>

        <section className="rounded-3xl bg-white/95 border border-white/60 shadow-panel backdrop-blur-sm p-6 space-y-5">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-ink/70 font-semibold">
                รายการใบเสนอราคา
              </p>
              <h2 className="font-display text-2xl text-ink">Quote pipeline (mock)</h2>
            </div>
            <div className="flex gap-3">
              <button onClick={handleExportQuotes} className="text-sm font-semibold text-pine hover:text-ink transition">Export CSV</button>
              <CsvImport
                title="นำเข้าใบเสนอราคา"
                convert={importQuotes}
                onImport={(rows) => updateData("quotes", (current) => mergeBy("id", current, rows))}
                className="text-sm font-semibold text-pine hover:text-ink transition"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <label className="flex items-center gap-2">
              <span className="text-ink/70">ค้นหา</span>
              <input
                type="text"
                placeholder="รหัส / ลูกค้า"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="rounded-full border border-ink/20 px-3 py-1"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-ink/70">สถานะ</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-full border border-ink/20 px-3 py-1"
              >
                {statusOptions.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-ink/70">โรงครัว</span>
              <select
                value={plantFilter}
                onChange={(e) => setPlantFilter(e.target.value)}
                className="rounded-full border border-ink/20 px-3 py-1"
              >
                {plantOptions.map((plant) => (
                  <option key={plant}>{plant}</option>
                ))}
              </select>
            </label>
          </div>
          {searchTerm !== "" || statusFilter !== "ทั้งหมด" || plantFilter !== "ทั้งหมด" ? (
            <p className="text-xs text-ink/70">
              กำลังกรอง: ค้นหา = {searchTerm || "*"} · สถานะ = {statusFilter} · โรงครัว = {plantFilter}
            </p>
          ) : null}
          {rowError && <p className="text-sm text-ember-dark" role="alert">{rowError}</p>}
          <div className="overflow-x-auto">
            <SortableTable
              columns={columns}
              data={filteredQuotes}
              rowKey={(row) => row.id}
              defaultSort={{ key: "effectiveDate", direction: "asc" }}
              onRowClick={(row) => setSelected({ id: row.id, at: Date.now() })}
            />
          </div>
        </section>

        {selectedQuote && (
          <DetailDrawer
            title="รายละเอียดใบเสนอราคา"
            subtitle={selectedQuote.id}
            opened={selected.at}
            actions={
              <Link
                href={`/procurement/new?quote=${encodeURIComponent(selectedQuote.id)}`}
                className="rounded-full bg-ink text-clay px-4 py-2 text-sm font-semibold shadow-panel"
              >
                สร้าง PO จากใบนี้
              </Link>
            }
          >
            <div className="space-y-4 text-sm text-ink/80">
              <p>
                <span className="font-semibold">ลูกค้า:</span> {selectedQuote.client}
              </p>
              <p>
                <span className="font-semibold">โรงครัว:</span> {selectedQuote.plant}
              </p>
              <p>
                <span className="font-semibold">จำนวนหัว:</span> {selectedQuote.mealCount.toLocaleString()}
              </p>
              <p>
                <span className="font-semibold">ราคา/หัว:</span> ฿{selectedQuote.pricePerHead.toLocaleString()}
              </p>
              <p>
                <span className="font-semibold">ยอดรวมโดยประมาณ:</span> ฿
                {(selectedQuote.mealCount * selectedQuote.pricePerHead).toLocaleString()}
              </p>
              <p>
                <span className="font-semibold">หมายเหตุ:</span> {selectedQuote.note}
              </p>
            </div>
          </DetailDrawer>
        )}
      </div>
    </div>
  );
}
