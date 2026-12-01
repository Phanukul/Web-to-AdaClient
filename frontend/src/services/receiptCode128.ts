// Code 128 symbol patterns (public symbology data; see GS1 General Specifications).
// Each digit is the width of the next alternating black bar or white space.
const PATTERNS = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 " +
  "221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 " +
  "221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 " +
  "212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 " +
  "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 " +
  "231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 " +
  "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 " +
  "112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
  "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 " +
  "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 " +
  "114131 311141 411131 211412 211214 211232 2331112"
).split(" ");

export function code128Symbols(value: string): number[] | null {
  if (!value || /[^\x20-\x7e]/.test(value)) return null;

  const symbols: number[] = [];
  let index = 0;
  let numeric = false;
  const leadingDigits = value.match(/^\d+/)?.[0].length ?? 0;
  if (leadingDigits >= 4 && leadingDigits % 2 === 0) {
    symbols.push(105); // Start C
    numeric = true;
  } else {
    symbols.push(104); // Start B
  }

  while (index < value.length) {
    const digitRun = value.slice(index).match(/^\d+/)?.[0].length ?? 0;
    if (numeric) {
      if (digitRun >= 2) {
        symbols.push(Number(value.slice(index, index + 2)));
        index += 2;
        continue;
      }
      symbols.push(100); // Switch to B
      numeric = false;
    } else if (digitRun >= 4) {
      symbols.push(99); // Switch to C
      numeric = true;
    } else {
      symbols.push(value.charCodeAt(index) - 32);
      index += 1;
    }
  }

  const checksum = symbols.reduce((sum, symbol, position) => sum + symbol * position, symbols[0]) % 103;
  return [...symbols, checksum, 106];
}

export function code128Svg(value: string): string | null {
  const symbols = code128Symbols(value);
  if (!symbols) return null;

  const quietZone = 10;
  let x = quietZone;
  const bars: string[] = [];
  for (const symbol of symbols) {
    const pattern = PATTERNS[symbol];
    if (!pattern) return null;
    for (let index = 0; index < pattern.length; index += 1) {
      const width = Number(pattern[index]);
      if (index % 2 === 0) bars.push(`<rect x="${x}" y="0" width="${width}" height="48"/>`);
      x += width;
    }
  }
  const totalWidth = x + quietZone;
  const safeLabel = value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<svg class="code128" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} 48" role="img" aria-label="บาร์โค้ดเลขที่บิล ${safeLabel}" preserveAspectRatio="none"><rect width="${totalWidth}" height="48" fill="#fff"/><g fill="#000">${bars.join("")}</g></svg>`;
}
