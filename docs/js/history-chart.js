// History chart on the end screen (specs/workouts.md#history-chart): T30 over
// time for one workout, as inline SVG. Points evenly spaced in date order; the
// last point (the session just finished) is highlighted.

const NS = 'http://www.w3.org/2000/svg';
const W = 320;
const H = 170;
const PAD = { left: 36, right: 12, top: 12, bottom: 34 };
const COLORS = { grid: '#0e2142', text: '#9aabc8', line: '#f5c518', current: '#e8eef8' };

function svgEl(name, attrs, text) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

function shortDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// entries: history entries for one workout, oldest first (at least two).
export function historyChart(entries) {
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'history-chart', role: 'img', 'aria-label': 'Recovery score history' });
  const values = entries.map((e) => e.t30);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const pad = Math.max(5, (hi - lo) * 0.1);
  lo = Math.max(0, Math.floor(lo - pad));
  hi = Math.ceil(hi + pad);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (entries.length === 1 ? plotW / 2 : (i / (entries.length - 1)) * plotW);
  const y = (v) => PAD.top + (1 - (v - lo) / (hi - lo)) * plotH;

  // Frame, y labels and axis caption.
  svg.append(
    svgEl('line', { x1: PAD.left, y1: PAD.top, x2: PAD.left, y2: PAD.top + plotH, stroke: COLORS.grid }),
    svgEl('line', { x1: PAD.left, y1: PAD.top + plotH, x2: PAD.left + plotW, y2: PAD.top + plotH, stroke: COLORS.grid }),
    svgEl('text', { x: PAD.left - 4, y: PAD.top + 4, fill: COLORS.text, 'font-size': 10, 'text-anchor': 'end' }, hi),
    svgEl('text', { x: PAD.left - 4, y: PAD.top + plotH, fill: COLORS.text, 'font-size': 10, 'text-anchor': 'end' }, lo),
    svgEl('text', { x: PAD.left + 4, y: PAD.top + 10, fill: COLORS.text, 'font-size': 10 }, 'T30 (s), lower is better'),
  );

  // First and last dates under the axis.
  const dateY = PAD.top + plotH + 14;
  svg.append(
    svgEl('text', { x: x(0), y: dateY, fill: COLORS.text, 'font-size': 10, 'text-anchor': 'start' }, shortDate(entries[0].date)),
    svgEl('text', { x: x(entries.length - 1), y: dateY, fill: COLORS.text, 'font-size': 10, 'text-anchor': 'end' }, shortDate(entries[entries.length - 1].date)),
  );

  // Line and points.
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  svg.append(svgEl('polyline', { points, fill: 'none', stroke: COLORS.line, 'stroke-width': 2 }));
  values.forEach((v, i) => {
    const current = i === values.length - 1;
    svg.append(
      svgEl('circle', {
        cx: x(i),
        cy: y(v),
        r: current ? 5 : 3,
        fill: current ? COLORS.current : COLORS.line,
      }),
    );
  });
  return svg;
}
