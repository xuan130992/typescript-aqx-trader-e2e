/** Reads the first number in a UI string: "10,000", "0.1 / 0", "$1,000.00". Returns NaN for "--". */
export function parseNumber(text: string): number {
  const match = text.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : NaN;
}

/** 0.0001 -> 4. Handles exponent notation, because String(0.00001) is "1e-5". */
function decimalsOf(point: number): number {
  const [mantissa, exponent = '0'] = String(point).split('e-');
  return (mantissa.split('.')[1]?.length ?? 0) + Number(exponent);
}

export function roundToPoint(price: number, point: number): number {
  return Number(price.toFixed(decimalsOf(point)));
}
