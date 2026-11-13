/**
 * Banknote ornaments (guilloche) as SVG data URIs.
 * Generated once at module load; deterministic, so server and client agree.
 */
function svgUrl(inner: string, w: number, h: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function rosette(size: number, opacity: number, curves: number) {
  const c = size / 2;
  let paths = "";
  for (let k = 0; k < curves; k++) {
    let d = "";
    for (let t = 0; t <= 360; t += 3) {
      const a = (t * Math.PI) / 180;
      const r = c * 0.62 + Math.sin(a * 9 + k * 0.29) * c * 0.2 + Math.sin(a * 3 - k * 0.15) * c * 0.08;
      d += `${t ? "L" : "M"}${(c + r * Math.cos(a)).toFixed(1)} ${(c + r * Math.sin(a)).toFixed(1)}`;
    }
    paths += `<path d="${d}Z"/>`;
  }
  return svgUrl(`<g fill="none" stroke="#fff" stroke-opacity="${opacity}" stroke-width=".6">${paths}</g>`, size, size);
}

function wave(w: number, h: number, opacity: number) {
  let paths = "";
  for (let k = 0; k < 9; k++) {
    let d = "";
    for (let x = 0; x <= w; x += 5) {
      const y = h * 0.55 + Math.sin((x / w) * Math.PI * 2.4 + k * 0.38) * h * 0.3;
      d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
    }
    paths += `<path d="${d}"/>`;
  }
  return svgUrl(`<g fill="none" stroke="#fff" stroke-opacity="${opacity}" stroke-width=".6">${paths}</g>`, w, h);
}

export const ORNAMENT_VARS = {
  "--rosette": rosette(240, 0.15, 22),
  "--rosette-lg": rosette(520, 0.2, 34),
  "--wave": wave(400, 70, 0.1),
} as React.CSSProperties;
