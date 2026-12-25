# Catering Control Tower

A Thai demo of a control room for a company that cooks for factory canteens: recipes, kitchens, ingredient prices,
quotes, purchase orders and stock. Built in December 2025 and online since March 2026 to show the screens and the flow.

Live: <https://stock.kasidit-wans.com>

**It is a front-end demo.** All names, prices and customers are invented. There is no server, no login and no
connection to Odoo or any other system. What you change is kept in your own browser; "รีเซ็ตข้อมูลตัวอย่าง" on the
first page brings the sample data back.

## What works

- All pages share the same data: a new recipe, quote, order or stock adjustment shows up everywhere it is used, also in
  other open tabs.
- Edit in the tables; add recipes, kitchens, quotes and orders; start an order from a quote.
- CSV export and import on every list. Import shows a preview, updates rows it knows, adds new ones and leaves out rows
  that are incomplete.
- A stock adjustment recalculates the days of cover and cannot go below zero.
- Negative and empty numbers are refused with a sentence, in the tables, the forms and the CSV import.
- "Export PDF" opens the print dialog of the browser.

The charts for weekly cost, ingredient prices and meal share, the production plan and the menu calendar are fixed sample data.

## Run

Node 20.9 or newer. Next.js, React, TypeScript, Tailwind CSS, Recharts.

```bash
npm ci
npm run dev     # http://localhost:3000
npm test        # CSV, import rules, stock, numbers, two open tabs, safety headers
npm run lint
npm run build
```

| Folder | Content |
| --- | --- |
| `src/data` | sample data and the store that keeps the changes |
| `src/lib` | CSV, import rules, checks, dates, page titles |
| `src/app` | one folder per page |

A push to `main` publishes through Vercel.
