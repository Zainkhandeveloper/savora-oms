/** Canonical inventory units shown in Admin → Inventory and Menu recipes */

export type InventoryUnitKind = 'weight' | 'piece' | 'volume';

export const INVENTORY_UNITS = [
  { value: 'kg', label: 'Kilogram (kg)', kind: 'weight' as const },
  { value: 'g', label: 'Gram (g)', kind: 'weight' as const },
  { value: 'piece', label: 'Piece', kind: 'piece' as const },
  { value: 'liter', label: 'Liter', kind: 'volume' as const },
  { value: 'ml', label: 'Milliliter (ml)', kind: 'volume' as const },
] as const;

export type InventoryUnitValue = (typeof INVENTORY_UNITS)[number]['value'];

export function unitKindFor(unit: string): InventoryUnitKind {
  const found = INVENTORY_UNITS.find((u) => u.value === unit);
  if (found) return found.kind;
  const lower = unit.toLowerCase();
  if (['piece', 'pieces', 'pc', 'pcs', 'unit', 'units'].includes(lower)) return 'piece';
  if (['liter', 'litre', 'l', 'ml', 'milliliter', 'millilitre'].includes(lower)) return 'volume';
  return 'weight';
}

export function unitLabel(unit: string): string {
  return INVENTORY_UNITS.find((u) => u.value === unit)?.label ?? unit;
}
