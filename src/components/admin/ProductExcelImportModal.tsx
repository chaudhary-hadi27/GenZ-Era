"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  buildProductsFromRows,
  detectColumnMapping,
  type ExcelFieldKey,
} from "@/lib/excel-product-parser";

const FIELD_LABELS: Array<{ key: ExcelFieldKey; label: string; required?: boolean }> = [
  { key: "name", label: "Product Name *", required: true },
  { key: "priceRs", label: "Price / Rate (Rs.) *", required: true },
  { key: "color", label: "Color(s)" },
  { key: "colorPrices", label: "Color Prices (e.g. Black:1500, Gold:1800)" },
  { key: "sizes", label: "Sizes / Options" },
  { key: "category", label: "Category" },
  { key: "stock", label: "Stock / Qty (blank = Unlimited)" },
  { key: "costPriceRs", label: "Cost Price (Rs.)" },
  { key: "compareAtPriceRs", label: "Compare / MRP (Rs.)" },
  { key: "sku", label: "SKU / Code" },
  { key: "description", label: "Description" },
];

export function ProductExcelImportModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Array<Record<string, unknown>>>([]);
  const [mapping, setMapping] = useState<Partial<Record<ExcelFieldKey, string>>>({});
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const parsed = useMemo(() => {
    if (rawRows.length === 0) return { products: [], skipped: 0 };
    return buildProductsFromRows(rawRows, mapping);
  }, [rawRows, mapping]);

  function handleFileChange(file: File | null) {
    if (!file) return;
    setError(null);
    setResultMsg(null);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          setError("No worksheet found in this file.");
          return;
        }
        const sheet = workbook.Sheets[sheetName];
        const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
          defval: "",
        });
        if (jsonRows.length === 0) {
          setError("This spreadsheet has no data rows.");
          return;
        }
        const detectedHeaders = Object.keys(jsonRows[0] ?? {});
        setHeaders(detectedHeaders);
        setRawRows(jsonRows);
        setMapping(detectColumnMapping(detectedHeaders));
      } catch {
        setError("Could not read this file. Please upload a valid .xlsx, .xls, or .csv file.");
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function downloadTemplate() {
    const sample = [
      {
        "Product Name": "AirPods Pro Gen 2",
        Category: "Audio",
        "Rate (Rs)": 4500,
        "Cost Price": 2800,
        "Compare Price": 6000,
        Colors: "White, Black, Gold",
        "Color Prices": "White:4500, Black:4800, Gold:5200",
        Stock: "",
        SKU: "AP-PRO-2",
        Description: "Active Noise Cancellation wireless earbuds",
      },
      {
        "Product Name": "Classic Cotton Hoodie",
        Category: "Apparel",
        "Rate (Rs)": 2400,
        "Cost Price": 1400,
        "Compare Price": 3200,
        Colors: "Black, Navy",
        "Color Prices": "",
        Sizes: "M, L, XL",
        Stock: 25,
        SKU: "HD-01",
        Description: "Heavyweight fleece hoodie",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "products-import-template.xlsx");
  }

  async function handleImport() {
    if (parsed.products.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      const res = await fetch("/api/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: parsed.products }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        imported?: number;
        createdCategories?: number;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Import failed");
        return;
      }
      setResultMsg(
        `Imported ${data.imported ?? parsed.products.length} products${
          data.createdCategories ? ` and created ${data.createdCategories} new categories` : ""
        }!`
      );
      router.refresh();
      setTimeout(() => {
        setOpen(false);
        setRawRows([]);
        setHeaders([]);
        setResultMsg(null);
      }, 1400);
    } catch {
      setError("Network error while importing products.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-secondary text-sm px-3.5 py-2 inline-flex items-center gap-1.5"
      >
        <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
        <span>Import Excel</span>
      </button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Smart Excel / CSV Product Importer"
        size="xl"
      >
        <div className="space-y-5">
          {/* Upload + Template */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl border border-dashed border-border bg-glass">
            <div className="space-y-1">
              <div className="text-sm font-bold text-brand">
                Upload .xlsx, .xls, or .csv sheet
              </div>
              <p className="text-xs text-muted">
                Automatically detects Product Name, Rates, Colors, Color Prices (e.g. Black:1500, Gold:1800), Sizes, Categories &amp; Stock.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={downloadTemplate}
                className="btn-secondary text-xs px-3 py-2 inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Sample Excel
              </button>
              <label className="btn-primary text-xs px-3.5 py-2 inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{fileName ? "Change File" : "Choose File"}</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    handleFileChange(e.target.files?.[0] ?? null);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-xs font-semibold text-danger flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {resultMsg && (
            <div className="p-3 rounded-xl bg-success/10 border border-success/20 text-xs font-bold text-success flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{resultMsg}</span>
            </div>
          )}

          {headers.length > 0 && (
            <>
              {/* Smart Column Mapping */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                    Detected Column Mapping ({fileName})
                  </h3>
                  <span className="text-xs text-muted">
                    {rawRows.length} rows → <strong>{parsed.products.length}</strong> products
                    {parsed.skipped > 0 ? ` (${parsed.skipped} skipped)` : ""}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 p-3 rounded-xl border border-border bg-card-bg">
                  {FIELD_LABELS.map((f) => (
                    <label key={f.key} className="space-y-1 text-xs">
                      <span className="font-semibold text-text block">{f.label}</span>
                      <select
                        value={mapping[f.key] ?? ""}
                        onChange={(e) =>
                          setMapping((prev) => ({
                            ...prev,
                            [f.key]: e.target.value || undefined,
                          }))
                        }
                        className="select text-xs py-1.5 px-2 w-full"
                      >
                        <option value="">— Not mapped —</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>

              {/* Preview Table */}
              {parsed.products.length > 0 && (
                <div className="border border-border rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-glass border-b border-border text-xs font-bold text-brand">
                    Preview (first {Math.min(15, parsed.products.length)} of {parsed.products.length})
                  </div>
                  <div className="overflow-x-auto max-h-64">
                    <table className="data-table text-xs">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Base Rate</th>
                          <th>Colors / Variants</th>
                          <th>Stock</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsed.products.slice(0, 15).map((p, idx) => (
                          <tr key={idx}>
                            <td className="font-semibold">{p.name}</td>
                            <td className="text-muted">{p.categoryName || "—"}</td>
                            <td className="font-bold">Rs. {p.priceRs.toLocaleString()}</td>
                            <td>
                              {p.variants.length === 0 ? (
                                <span className="text-muted">—</span>
                              ) : (
                                <div className="flex flex-wrap gap-1">
                                  {p.variants.flatMap((v) =>
                                    v.options.map((o) => {
                                      const eff = Math.round(p.priceRs + o.priceModifier / 100);
                                      return (
                                        <span
                                          key={`${v.type}-${o.label}`}
                                          className="px-1.5 py-0.5 rounded bg-surface border border-border text-[10px] font-semibold"
                                        >
                                          {o.label}
                                          {o.priceModifier !== 0 ? ` (Rs.${eff})` : ""}
                                        </span>
                                      );
                                    })
                                  )}
                                </div>
                              )}
                            </td>
                            <td>{p.trackStock ? p.stock : "Unlimited"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-secondary text-xs px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={importing || parsed.products.length === 0}
                  onClick={handleImport}
                  className="btn-primary text-xs px-5 py-2 inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Importing…</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Import {parsed.products.length} Products</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
