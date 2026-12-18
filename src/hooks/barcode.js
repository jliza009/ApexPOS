/** Match product by SKU or optional barcode field (case-insensitive). */
export function findProductByScan(products, value) {
  const v = String(value || '').trim();
  if (!v) return null;
  const lower = v.toLowerCase();
  return products.find(
    (p) =>
      p.sku?.toLowerCase() === lower ||
      (p.barcode && String(p.barcode).toLowerCase() === lower)
  );
}
