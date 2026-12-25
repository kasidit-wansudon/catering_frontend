export type CsvRecord = Record<string, string>;

const cell = (value: unknown) => {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function toCsv<T extends object>(headers: (keyof T & string)[], rows: T[]) {
  return [headers.join(","), ...rows.map((row) => headers.map((h) => cell(row[h])).join(","))].join("\r\n");
}

// The BOM makes Excel read Thai text correctly.
export function downloadCsv(fileName: string, csv: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function parseRows(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') value += ch;
      else if (text[i + 1] === '"') value += text[++i];
      else quoted = false;
    } else if (ch === '"' && value.trim() === "") {
      value = "";
      quoted = true;
    } else if (ch === ",") {
      row.push(value.trim());
      value = "";
    } else if (ch === "\n") {
      rows.push([...row, value.trim()]);
      row = [];
      value = "";
    } else if (ch !== "\r") {
      value += ch;
    }
  }
  rows.push([...row, value.trim()]);
  return rows.filter((cells) => cells.some((c) => c !== ""));
}

export function parseCsv(text: string): CsvRecord[] {
  const [headers, ...rows] = parseRows(text.replace(/^\uFEFF/, ""));
  if (!headers) return [];
  return rows.map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ""])));
}
