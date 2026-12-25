"use client";

import { Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ProcurementOrder } from "@/data/mock-dashboard";
import { updateData, useData } from "@/data/store";
import { mergeBy, nextNumber } from "@/lib/importers";
import ProcurementForm, {
  type ProcurementFormValues,
  type ProcurementItemRow,
} from "@/components/procurement/ProcurementForm";

// Orders from the sample data only have a summary such as "เนื้ออกไก่ 900 กก.".
function itemsOf(po: ProcurementOrder): ProcurementItemRow[] {
  if (po.items) return po.items;
  const match = /^(.+?)\s+([\d.,]+)\s*(\S+)?$/.exec(po.itemSummary);
  const qty = Number(match?.[2].replace(/,/g, "")) || 1;
  return [{ name: match?.[1] ?? po.itemSummary, qty, uom: match?.[3] ?? "หน่วย", price: Math.round((po.total / qty) * 100) / 100 }];
}

function NewPOPageContent() {
  const router = useRouter();
  const saved = useRef(false);
  const searchParams = useSearchParams();
  const { orders, factories, quotes } = useData();
  const existingPO = orders.find((po) => po.poNumber === searchParams.get("po"));
  const quote = quotes.find((q) => q.id === searchParams.get("quote"));
  const kitchens = factories.map((f) => f.name);

  const initialValues: Partial<ProcurementFormValues> = existingPO
    ? {
        supplier: existingPO.supplier,
        kitchen: existingPO.kitchen,
        eta: /^\d{4}-\d{2}-\d{2}T/.test(existingPO.eta) ? existingPO.eta : undefined,
        status: existingPO.status,
        notes: existingPO.notes,
        includeQA: existingPO.includeQA,
      }
    : quote
      ? {
          kitchen: kitchens.includes(quote.plant) ? quote.plant : undefined,
          notes: `สำหรับใบเสนอราคา ${quote.id} · ${quote.client} · ${quote.mealCount.toLocaleString()} หัว/มื้อ`,
        }
      : {};

  const handleSubmit = ({ values, items, totalAmount }: {
    values: ProcurementFormValues;
    items: ProcurementItemRow[];
    totalAmount: number;
  }) => {
    if (saved.current) return; // the second click of a double click
    saved.current = true;
    updateData("orders", (rows) =>
      mergeBy("poNumber", rows, [
        {
          ...values,
          poNumber: existingPO?.poNumber ?? nextNumber(rows.map((po) => po.poNumber), "PO-", 4),
          items,
          itemSummary: items.map((i) => `${i.name} ${i.qty.toLocaleString()} ${i.uom}`).join(", "),
          total: totalAmount,
        },
      ]),
    );
    router.push("/procurement");
  };

  return (
    <ProcurementForm
      key={existingPO?.poNumber ?? quote?.id ?? "new"}
      title={existingPO ? `แก้ไขใบสั่งซื้อ ${existingPO.poNumber}` : "สร้างใบสั่งซื้อวัตถุดิบใหม่"}
      description="รายละเอียดวัตถุดิบ ราคาต่อหน่วย และกำหนดส่ง (ข้อมูล mock ยังไม่เชื่อมระบบจริง)"
      suppliers={[...new Set(orders.map((po) => po.supplier))]}
      kitchens={kitchens}
      initialValues={initialValues}
      initialItems={existingPO && itemsOf(existingPO)}
      submitLabel={existingPO ? "บันทึกการแก้ไข" : "บันทึก PO (mock)"}
      cancelHref="/procurement"
      onSubmit={handleSubmit}
    />
  );
}

export default function NewPOPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-ink">
          กำลังโหลดฟอร์มจัดซื้อ...
        </div>
      }
    >
      <NewPOPageContent />
    </Suspense>
  );
}
