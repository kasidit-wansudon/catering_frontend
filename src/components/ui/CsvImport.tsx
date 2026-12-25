"use client";

import { useRef, useState, type ReactNode } from "react";
import { parseCsv, type CsvRecord } from "@/lib/csv";
import type { ImportResult } from "@/lib/importers";

type CsvImportProps<T> = {
  title: string;
  convert: (records: CsvRecord[]) => ImportResult<T>;
  onImport: (rows: T[], fileName: string) => void;
  className?: string;
  children?: ReactNode;
};

// Button that reads a CSV file, shows what was understood and hands over the valid rows.
export function CsvImport<T extends object>({ title, convert, onImport, className, children = "Import CSV" }: CsvImportProps<T>) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<(ImportResult<T> & { fileName: string }) | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setPreview({ ...convert(parseCsv(await file.text())), fileName: file.name });
  };

  const columns = Object.keys(preview?.rows[0] ?? {});

  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        accept=".csv"
        className="hidden"
        aria-label={title}
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {preview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 text-ink" role="dialog" aria-label={title}>
          <div className="bg-white rounded-3xl p-6 max-w-5xl w-full max-h-[80vh] overflow-auto text-left">
            <h2 className="font-display text-2xl mb-1">{title}</h2>
            <p className="text-sm text-ink/70 mb-4">
              {preview.fileName} · อ่านได้ {preview.rows.length} แถว
              {preview.skipped > 0 && ` · ข้าม ${preview.skipped} แถวที่ข้อมูลไม่ครบหรือไม่ถูกต้อง`}
            </p>
            {preview.rows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b">
                      {columns.map((key) => (
                        <th key={key} className="pb-2 pr-3 text-left font-semibold">{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.slice(0, 10).map((row, i) => (
                      <tr key={i} className="border-b border-ink/10">
                        {Object.values(row).map((value, j) => (
                          <td key={j} className="py-2 pr-3">{String(value)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.rows.length > 10 && (
                  <p className="py-2 text-center text-ink/70">... และอีก {preview.rows.length - 10} แถว</p>
                )}
              </div>
            ) : (
              <p className="text-ember-dark">ไม่พบข้อมูลที่ใช้ได้ ลอง Export CSV เพื่อดูชื่อคอลัมน์ที่ต้องมี</p>
            )}
            <div className="mt-6 flex gap-4 justify-end">
              <button type="button" onClick={() => setPreview(null)} className="px-6 py-2 border border-ink/20 rounded-full hover:bg-ink/5 transition">
                ยกเลิก
              </button>
              {preview.rows.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onImport(preview.rows, preview.fileName);
                    setPreview(null);
                  }}
                  className="px-6 py-2 bg-pine text-clay rounded-full hover:bg-pine/90 transition"
                >
                  นำเข้า
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
