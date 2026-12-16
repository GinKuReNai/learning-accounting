export const lots = [
  { units: 5, unitCost: 100 },
  { units: 5, unitCost: 140 },
] as const;
export const availableUnits = lots.reduce((sum, lot) => sum + lot.units, 0);
const totalCost = lots.reduce((sum, lot) => sum + lot.units * lot.unitCost, 0);

export function inventoryComparison(sold: number) {
  if (!Number.isInteger(sold) || sold < 0 || sold > availableUnits) throw new RangeError('払出数量が在庫数量の範囲外です');
  let remaining = sold;
  let fifo = 0;
  for (const lot of lots) {
    const withdrawn = Math.min(remaining, lot.units);
    fifo += withdrawn * lot.unitCost;
    remaining -= withdrawn;
  }
  const moving = sold * (totalCost / availableUnits);
  return {
    unitsRemaining: availableUnits - sold,
    fifo: { issued: fifo, ending: totalCost - fifo },
    moving: { issued: moving, ending: totalCost - moving },
  };
}
