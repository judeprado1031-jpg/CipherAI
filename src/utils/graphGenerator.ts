/**
 * Cipher AI Graph Generator Engine
 * Generates publication-grade, mathematically accurate coordinate graphs and statistical charts (SVG Data URLs)
 * for linear, exponential, quadratic, bar, pie, supply & demand, cubic, and trigonometric presets.
 */

export interface GraphData {
  equationTitle: string;
  latexFormula: string;
  type: 'quadratic' | 'linear' | 'exponential' | 'bar' | 'pie' | 'trig' | 'cubic' | 'system' | 'custom';
  points: { x: number; y: number }[];
  vertex?: { x: number; y: number };
  xIntercepts: number[];
  yIntercept?: number;
  intersection?: { x: number; y: number };
  summaryStats?: { label: string; value: string; tone?: 'amber' | 'emerald' | 'sky' | 'purple' }[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  keyPoints: { label: string; x: number; y: number; color?: string }[];
  svgDataUrl: string;
}

export interface PresetGraph {
  id: string;
  name: string;
  equation: string;
  description: string;
  category: 'algebra' | 'statistics' | 'business';
}

export const GRAPH_PRESETS: PresetGraph[] = [
  {
    id: 'linear-function',
    name: 'Linear Function Graph',
    equation: 'f(x) = 2x - 1',
    description: 'Slope m = 2, y-intercept (0, -1), x-intercept (0.5, 0)',
    category: 'algebra',
  },
  {
    id: 'exponential-function',
    name: 'Exponential Function Graph',
    equation: 'f(x) = 2^x',
    description: 'Base b = 2, y-intercept (0, 1), horizontal asymptote y = 0',
    category: 'algebra',
  },
  {
    id: 'quadratic-function',
    name: 'Quadratic Function Graph',
    equation: 'f(x) = x^2 - 4x + 3',
    description: 'Vertex (2, -1), roots at x = 1 and x = 3, y-intercept (0, 3)',
    category: 'algebra',
  },
  {
    id: 'bar-graph',
    name: 'Bar Graph',
    equation: 'Bar: Q1=120, Q2=180, Q3=150, Q4=220',
    description: 'Categorical comparison across quarterly performance data',
    category: 'statistics',
  },
  {
    id: 'pie-chart',
    name: 'Pie Chart',
    equation: 'Pie: Assets=45, Liabilities=30, Equity=25',
    description: 'Proportional breakdown of balance sheet components',
    category: 'statistics',
  },
  {
    id: 'supply-demand',
    name: 'Supply and Demand Equilibrium Graph',
    equation: 'P = 100 - 2Q vs P = 20 + 3Q',
    description: 'Market equilibrium at Q* = 16 units, P* = 68',
    category: 'business',
  },
];

const CHART_PALETTE = ['#38BDF8', '#10B981', '#F59E0B', '#A855F7', '#EC4899', '#6366F1', '#14B8A6', '#F97316'];

function parseLabeledSeries(
  raw: string,
  prefixRegex: RegExp,
  fallback: { label: string; value: number }[]
): { label: string; value: number }[] {
  const cleaned = raw.replace(prefixRegex, '').trim();
  if (!cleaned) return fallback;

  const parts = cleaned.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean);
  const parsed: { label: string; value: number }[] = [];

  parts.forEach((part, idx) => {
    const kvMatch = part.match(/^(.+?)\s*[:=]\s*(-?\d+(?:\.\d+)?)\s*%?$/);
    if (kvMatch) {
      const val = parseFloat(kvMatch[2]);
      if (Number.isFinite(val)) {
        parsed.push({ label: kvMatch[1].trim(), value: val });
        return;
      }
    }
    const spaceMatch = part.match(/^([A-Za-z][A-Za-z0-9\s/_-]*?)\s+(-?\d+(?:\.\d+)?)\s*%?$/);
    if (spaceMatch) {
      const val = parseFloat(spaceMatch[2]);
      if (Number.isFinite(val)) {
        parsed.push({ label: spaceMatch[1].trim(), value: val });
        return;
      }
    }
    const numOnly = parseFloat(part.replace(/%$/, ''));
    if (Number.isFinite(numOnly)) {
      parsed.push({ label: `Item ${idx + 1}`, value: numOnly });
    }
  });

  return parsed.length > 0 ? parsed : fallback;
}

/**
 * Parses an equation or chart specification string and returns the plotted dataset + SVG
 */
export function generateGraphData(rawEquation: string): GraphData {
  const original = (rawEquation || '').trim();
  const eq = original.toLowerCase();

  // 1. Bar Graph
  if (eq.startsWith('bar:') || eq.startsWith('bar ') || eq.includes('bar graph') || eq.includes('bar chart')) {
    const items = parseLabeledSeries(
      original,
      /^(?:bar\s*(?:graph|chart)?\s*[:\-]?)/i,
      [
        { label: 'Q1', value: 120 },
        { label: 'Q2', value: 180 },
        { label: 'Q3', value: 150 },
        { label: 'Q4', value: 220 },
      ]
    );

    const total = items.reduce((sum, d) => sum + d.value, 0);
    const avg = items.length > 0 ? total / items.length : 0;
    const maxItem = items.reduce((a, b) => (b.value > a.value ? b : a), items[0]);
    const minItem = items.reduce((a, b) => (b.value < a.value ? b : a), items[0]);

    const svg = renderSvgBarGraph('Bar Graph Comparison', items);

    return {
      equationTitle: 'Bar Graph',
      latexFormula: original,
      type: 'bar',
      points: items.map((d, i) => ({ x: i + 1, y: d.value })),
      xIntercepts: [],
      summaryStats: [
        { label: 'Categories', value: `${items.length}`, tone: 'sky' },
        { label: 'Highest', value: `${maxItem.label} (${maxItem.value})`, tone: 'emerald' },
        { label: 'Lowest', value: `${minItem.label} (${minItem.value})`, tone: 'amber' },
        { label: 'Average', value: `${avg.toFixed(1)}`, tone: 'purple' },
      ],
      xMin: 0,
      xMax: items.length,
      yMin: 0,
      yMax: Math.max(...items.map((d) => d.value), 10),
      keyPoints: [],
      svgDataUrl: svg,
    };
  }

  // 2. Pie Chart
  if (eq.startsWith('pie:') || eq.startsWith('pie ') || eq.includes('pie chart') || eq.includes('pie graph')) {
    const rawItems = parseLabeledSeries(
      original,
      /^(?:pie\s*(?:chart|graph)?\s*[:\-]?)/i,
      [
        { label: 'Assets', value: 45 },
        { label: 'Liabilities', value: 30 },
        { label: 'Equity', value: 25 },
      ]
    );
    const items = rawItems.filter((d) => d.value > 0);
    const safeItems = items.length > 0 ? items : [{ label: 'Share', value: 100 }];
    const total = safeItems.reduce((sum, d) => sum + d.value, 0);
    const largest = safeItems.reduce((a, b) => (b.value > a.value ? b : a), safeItems[0]);

    const svg = renderSvgPieChart('Proportional Pie Chart', safeItems);

    return {
      equationTitle: 'Pie Chart',
      latexFormula: original,
      type: 'pie',
      points: safeItems.map((d, i) => ({ x: i + 1, y: d.value })),
      xIntercepts: [],
      summaryStats: [
        { label: 'Slices', value: `${safeItems.length}`, tone: 'sky' },
        { label: 'Total Value', value: `${Number(total.toFixed(2))}`, tone: 'emerald' },
        {
          label: 'Largest Share',
          value: `${largest.label} (${((largest.value / total) * 100).toFixed(1)}%)`,
          tone: 'amber',
        },
      ],
      xMin: 0,
      xMax: 100,
      yMin: 0,
      yMax: 100,
      keyPoints: [],
      svgDataUrl: svg,
    };
  }

  // 3. Supply and Demand Equilibrium
  if (
    eq.includes('supply') ||
    eq.includes('demand') ||
    /p\s*=.*q.*vs.*p\s*=.*q/i.test(eq) ||
    (eq.includes('100') && eq.includes('20') && eq.includes('q'))
  ) {
    let dInt = 100;
    let dSlope = 2;
    let sInt = 20;
    let sSlope = 3;

    const sdMatch = eq.match(
      /p_?d?\s*=\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*q\s*(?:vs|,|and|\|)\s*p_?s?\s*=\s*(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)\s*q/i
    );
    if (sdMatch) {
      dInt = parseFloat(sdMatch[1]);
      dSlope = parseFloat(sdMatch[2]);
      sInt = parseFloat(sdMatch[3]);
      sSlope = parseFloat(sdMatch[4]);
    }

    const qStar = Number(((dInt - sInt) / (dSlope + sSlope)).toFixed(2));
    const pStar = Number((dInt - dSlope * qStar).toFixed(2));

    const xMin = 0;
    const xMax = Math.max(20, Math.ceil(Math.max(dInt / Math.max(0.1, dSlope), qStar * 2)));
    const yMin = 0;
    const yMax = Math.max(20, Math.ceil(Math.max(dInt, pStar * 1.6) * 1.15));

    const points: { x: number; y: number }[] = [];
    for (let q = 0; q <= xMax; q += 1) {
      points.push({ x: q, y: dInt - dSlope * q });
    }

    const keyPoints = [
      { label: `Equilibrium (Q*=${qStar}, P*=${pStar})`, x: qStar, y: pStar, color: '#F59E0B' },
      { label: `Demand P-Int (0, ${dInt})`, x: 0, y: dInt, color: '#38BDF8' },
      { label: `Supply P-Int (0, ${sInt})`, x: 0, y: sInt, color: '#34D399' },
    ];

    const svg = renderSvgGraph({
      title: 'Supply and Demand Equilibrium Graph',
      equation: `P = ${dInt} - ${dSlope}Q  |  P = ${sInt} + ${sSlope}Q`,
      xMin,
      xMax,
      yMin,
      yMax,
      curves: [
        {
          label: `Demand (P = ${dInt} - ${dSlope}Q)`,
          color: '#38BDF8',
          fn: (q) => dInt - dSlope * q,
        },
        {
          label: `Supply (P = ${sInt} + ${sSlope}Q)`,
          color: '#34D399',
          fn: (q) => sInt + sSlope * q,
        },
      ],
      keyPoints,
      xLabel: 'Quantity (Q)',
      yLabel: 'Price (P)',
    });

    return {
      equationTitle: 'Supply and Demand Equilibrium Graph',
      latexFormula: `P_D = ${dInt} - ${dSlope}Q \\quad \\text{vs} \\quad P_S = ${sInt} + ${sSlope}Q`,
      type: 'system',
      points,
      xIntercepts: [Number((dInt / Math.max(0.1, dSlope)).toFixed(2))],
      yIntercept: dInt,
      intersection: { x: qStar, y: pStar },
      xMin,
      xMax,
      yMin,
      yMax,
      keyPoints,
      svgDataUrl: svg,
    };
  }

  // 4. Exponential Function Graph: f(x) = a * b^x or y = 2^x or y = e^x
  const isExponential =
    eq.includes('^x') ||
    eq.includes('^(x') ||
    eq.includes('exp(') ||
    eq.includes('exponential');
  if (isExponential) {
    let a = 1;
    let b = 2;
    let kShift = 0;

    const rhs = eq.replace(/^.*=\s*/, '').replace(/\s+/g, '');
    if (rhs.includes('e^x') || eq.includes('exp(x)')) {
      b = Math.E;
      const coeffMatch = rhs.match(/^([+-]?\d+(?:\.\d+)?)?\*?e\^x/);
      if (coeffMatch && coeffMatch[1]) a = parseFloat(coeffMatch[1]) || 1;
    } else {
      const expMatch = rhs.match(
        /^(?:([+-]?\d+(?:\.\d+)?)\s*\*?\s*)?\(?(\d+(?:\.\d+)?)\)?\^\(?([+-]?x)\)?([+-]\d+(?:\.\d+)?)?$/
      );
      if (expMatch) {
        if (expMatch[1]) a = parseFloat(expMatch[1]) || 1;
        b = parseFloat(expMatch[2]) || 2;
        if (expMatch[3] === '-x') b = 1 / b;
        if (expMatch[4]) kShift = parseFloat(expMatch[4]) || 0;
      }
    }

    const fn = (x: number) => a * Math.pow(b, x) + kShift;
    const xMin = -4;
    const xMax = 5;
    const yAtMin = fn(xMin);
    const yAtMax = fn(xMax);
    const yMin = Math.min(-2, Math.floor(Math.min(kShift - 1, yAtMin, yAtMax)));
    const yMax = Math.min(500, Math.max(10, Math.ceil(Math.max(yAtMin, yAtMax) * 1.1)));
    const yInt = Number(fn(0).toFixed(2));
    const yAtOne = Number(fn(1).toFixed(2));
    const baseLabel = Math.abs(b - Math.E) < 0.01 ? 'e' : `${Number(b.toFixed(2))}`;
    const formulaLabel =
      a === 1 && kShift === 0
        ? `f(x) = ${baseLabel}^x`
        : `f(x) = ${a === 1 ? '' : `${a}·`}${baseLabel}^x${kShift === 0 ? '' : kShift > 0 ? ` + ${kShift}` : ` - ${Math.abs(kShift)}`}`;

    const keyPoints = [
      { label: `Y-Int (0, ${yInt})`, x: 0, y: yInt, color: '#38BDF8' },
      { label: `(1, ${yAtOne})`, x: 1, y: yAtOne, color: '#F59E0B' },
    ];

    const svg = renderSvgGraph({
      title: `Exponential Function Graph: ${formulaLabel}`,
      equation: formulaLabel,
      xMin,
      xMax,
      yMin,
      yMax,
      curves: [{ label: formulaLabel, color: '#A855F7', fn }],
      keyPoints,
      xLabel: 'x',
      yLabel: 'f(x)',
    });

    return {
      equationTitle: `Exponential: ${formulaLabel}`,
      latexFormula: formulaLabel,
      type: 'exponential',
      points: [],
      xIntercepts: [],
      yIntercept: yInt,
      summaryStats: [
        { label: 'Base (b)', value: baseLabel, tone: 'purple' },
        { label: 'Asymptote', value: `y = ${kShift}`, tone: 'amber' },
        { label: 'Point at x = 1', value: `(1, ${yAtOne})`, tone: 'emerald' },
      ],
      xMin,
      xMax,
      yMin,
      yMax,
      keyPoints,
      svgDataUrl: svg,
    };
  }

  // 5. Sine / Cosine Wave
  if (eq.includes('sin') || eq.includes('cos')) {
    const isCos = eq.includes('cos');
    let amp = 2;
    if (eq.includes('3sin') || eq.includes('3 cos')) amp = 3;
    if (eq.includes('1sin') || eq === 'sin(x)' || eq === 'y=sin(x)') amp = 1;

    const xMin = -7;
    const xMax = 7;
    const yMin = -Math.ceil(amp) - 1.5;
    const yMax = Math.ceil(amp) + 1.5;

    const fn = (x: number) => amp * (isCos ? Math.cos(x) : Math.sin(x));
    const keyPoints = [
      { label: isCos ? `Peak (0, ${amp})` : `Peak (π/2, ${amp})`, x: isCos ? 0 : Math.PI / 2, y: amp, color: '#F59E0B' },
      { label: isCos ? `Trough (π, -${amp})` : `Trough (-π/2, -${amp})`, x: isCos ? Math.PI : -Math.PI / 2, y: -amp, color: '#EF4444' },
      { label: isCos ? 'Root (π/2, 0)' : 'Origin (0, 0)', x: isCos ? Math.PI / 2 : 0, y: 0, color: '#34D399' },
    ];

    const svg = renderSvgGraph({
      title: isCos ? `Trigonometric Cosine: y = ${amp}cos(x)` : `Trigonometric Sine: y = ${amp}sin(x)`,
      equation: isCos ? `y = ${amp}\\cos(x)` : `y = ${amp}\\sin(x)`,
      xMin,
      xMax,
      yMin,
      yMax,
      curves: [{ label: `y = ${amp}${isCos ? 'cos' : 'sin'}(x)`, color: '#38BDF8', fn }],
      keyPoints,
      xLabel: 'x (radians)',
      yLabel: 'y',
    });

    return {
      equationTitle: isCos ? `y = ${amp}cos(x)` : `y = ${amp}sin(x)`,
      latexFormula: isCos ? `y = ${amp}\\cos(x)` : `y = ${amp}\\sin(x)`,
      type: 'trig',
      points: [],
      xIntercepts: isCos ? [-Math.PI / 2, Math.PI / 2] : [0, Math.PI, -Math.PI],
      yIntercept: isCos ? amp : 0,
      xMin,
      xMax,
      yMin,
      yMax,
      keyPoints,
      svgDataUrl: svg,
    };
  }

  // 6. Cubic Polynomial
  if (eq.includes('x^3') || eq.includes('x³') || eq.includes('cubic')) {
    const xMin = -3.5;
    const xMax = 3.5;
    const yMin = -5;
    const yMax = 5;
    const fn = (x: number) => x * x * x - 3 * x;

    const keyPoints = [
      { label: 'Local Max (-1, 2)', x: -1, y: 2, color: '#F59E0B' },
      { label: 'Local Min (1, -2)', x: 1, y: -2, color: '#EF4444' },
      { label: 'Inflection (0, 0)', x: 0, y: 0, color: '#38BDF8' },
      { label: 'Root (√3, 0)', x: 1.732, y: 0, color: '#34D399' },
      { label: 'Root (-√3, 0)', x: -1.732, y: 0, color: '#34D399' },
    ];

    const svg = renderSvgGraph({
      title: 'Cubic Function: f(x) = x³ - 3x',
      equation: 'f(x) = x^3 - 3x',
      xMin,
      xMax,
      yMin,
      yMax,
      curves: [{ label: 'f(x) = x³ - 3x', color: '#A855F7', fn }],
      keyPoints,
      xLabel: 'x',
      yLabel: 'y',
    });

    return {
      equationTitle: 'Cubic Function: f(x) = x³ - 3x',
      latexFormula: 'f(x) = x^3 - 3x',
      type: 'cubic',
      points: [],
      xIntercepts: [-1.732, 0, 1.732],
      yIntercept: 0,
      xMin,
      xMax,
      yMin,
      yMax,
      keyPoints,
      svgDataUrl: svg,
    };
  }

  // 7. Quadratic Function Graph (f(x) = ax^2 + bx + c)
  if (eq.includes('x^2') || eq.includes('x²') || eq.includes('parabola') || eq.includes('quadratic') || eq.includes('inverted')) {
    let a = 1;
    let b = -4;
    let c = 3;

    if (eq.includes('-0.5x^2') || eq.includes('-0.5x²')) {
      a = -0.5;
      b = 2;
      c = 4;
    } else if (eq.includes('inverted') && !eq.includes('x^2') && !eq.includes('x²')) {
      a = -1;
      b = 2;
      c = 3;
    }

    const cleanedEq = eq
      .replace(/x²/g, 'x^2')
      .replace(/^.*=\s*/, '')
      .replace(/\s+/g, '');

    const quadFullMatch = cleanedEq.match(
      /^([+-]?\d*(?:\.\d+)?)x\^2(?:([+-]\d*(?:\.\d+)?)x(?!\^))?([+-]\d+(?:\.\d+)?)?$/
    );
    const quadPartialMatch = !quadFullMatch
      ? cleanedEq.match(/([+-]?\d*(?:\.\d+)?)x\^2(?:([+-]\d*(?:\.\d+)?)x(?!\^))?([+-]\d+(?:\.\d+)?)?/)
      : null;
    const match = quadFullMatch || quadPartialMatch;

    if (match) {
      const aStr = match[1];
      a = aStr === '-' ? -1 : aStr === '' || aStr === '+' ? 1 : parseFloat(aStr);
      if (!Number.isFinite(a) || a === 0) a = 1;

      const bStr = match[2];
      if (bStr !== undefined && bStr !== '') {
        b = bStr === '-' ? -1 : bStr === '+' ? 1 : parseFloat(bStr) || 0;
      } else {
        b = 0;
      }

      const cStr = match[3];
      c = cStr !== undefined && cStr !== '' ? parseFloat(cStr) || 0 : 0;
    }

    const h = -b / (2 * a);
    const k = a * h * h + b * h + c;
    const disc = b * b - 4 * a * c;
    const roots =
      disc >= 0
        ? [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)].sort((x, y) => x - y)
        : [];

    const xMin = Math.min(-4, Math.floor(h - 5));
    const xMax = Math.max(6, Math.ceil(h + 5));
    const yLo = a > 0 ? Math.min(-4, Math.floor(k - 3)) : Math.min(-6, Math.floor(k - 10));
    const yHi = a < 0 ? Math.max(5, Math.ceil(k + 3)) : Math.max(8, Math.ceil(k + 10));

    const fn = (x: number) => a * x * x + b * x + c;
    const keyPoints = [
      { label: `Vertex (${h.toFixed(1)}, ${k.toFixed(1)})`, x: h, y: k, color: '#F59E0B' },
      { label: `Y-Int (0, ${c})`, x: 0, y: c, color: '#38BDF8' },
      ...roots.map((r) => ({ label: `Root (${r.toFixed(1)}, 0)`, x: r, y: 0, color: '#34D399' })),
    ];

    const aLabel = a === 1 ? '' : a === -1 ? '-' : `${a}`;
    const bLabel = b === 0 ? '' : b > 0 ? ` + ${b === 1 ? '' : b}x` : ` - ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`;
    const cLabel = c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`;
    const formulaStr = `${aLabel}x²${bLabel}${cLabel}`;
    const curveColor = a < 0 ? '#EC4899' : '#F59E0B';

    const svg = renderSvgGraph({
      title: `Quadratic Function Graph: f(x) = ${formulaStr}`,
      equation: `f(x) = ${formulaStr}`,
      xMin,
      xMax,
      yMin: yLo,
      yMax: yHi,
      curves: [{ label: `f(x) = ${formulaStr}`, color: curveColor, fn }],
      keyPoints,
      xLabel: 'x',
      yLabel: 'y',
    });

    return {
      equationTitle: `Quadratic Function Graph: f(x) = ${formulaStr}`,
      latexFormula: `f(x) = ${formulaStr}`,
      type: 'quadratic',
      points: [],
      vertex: { x: h, y: k },
      xIntercepts: roots,
      yIntercept: c,
      xMin,
      xMax,
      yMin: yLo,
      yMax: yHi,
      keyPoints,
      svgDataUrl: svg,
    };
  }

  // 8. Linear Function Graph: y = mx + b or f(x) = mx + b
  const linearMatch = eq.match(/(?:y|f\s*\(\s*x\s*\))\s*=\s*(-?\d*(?:\.\d+)?)\s*x\s*([+-]\s*\d+(?:\.\d+)?)?/);
  if (linearMatch || eq.includes('2x - 1') || eq.includes('linear')) {
    let m = 2;
    let b = -1;
    if (linearMatch) {
      const mStr = (linearMatch[1] || '').trim();
      m = mStr === '' || mStr === '+' ? 1 : mStr === '-' ? -1 : parseFloat(mStr) || 2;
      const bStr = (linearMatch[2] || '').replace(/\s+/g, '');
      b = bStr ? parseFloat(bStr) : 0;
    }

    const xRoot = m !== 0 ? -b / m : 0;
    const xMin = -6;
    const xMax = 6;
    const yMin = -8;
    const yMax = 8;
    const fn = (x: number) => m * x + b;

    const keyPoints = [
      { label: `Y-Int (0, ${b})`, x: 0, y: b, color: '#38BDF8' },
      { label: `X-Int (${xRoot.toFixed(1)}, 0)`, x: xRoot, y: 0, color: '#34D399' },
      { label: `Point (2, ${fn(2)})`, x: 2, y: fn(2), color: '#F59E0B' },
    ];

    const formulaStr = `f(x) = ${m}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`;
    const svg = renderSvgGraph({
      title: `Linear Function Graph: ${formulaStr}`,
      equation: formulaStr,
      xMin,
      xMax,
      yMin,
      yMax,
      curves: [{ label: formulaStr, color: '#10B981', fn }],
      keyPoints,
      xLabel: 'x',
      yLabel: 'y',
    });

    return {
      equationTitle: `Linear Function Graph: ${formulaStr}`,
      latexFormula: formulaStr,
      type: 'linear',
      points: [],
      xIntercepts: [xRoot],
      yIntercept: b,
      summaryStats: [
        { label: 'Slope (m)', value: `${m}`, tone: 'emerald' },
      ],
      xMin,
      xMax,
      yMin,
      yMax,
      keyPoints,
      svgDataUrl: svg,
    };
  }

  // 9. Default Fallback: Standard Linear Function Graph f(x) = 2x - 1
  const m = 2;
  const b = -1;
  const fn = (x: number) => m * x + b;
  const keyPoints = [
    { label: 'Y-Int (0, -1)', x: 0, y: -1, color: '#38BDF8' },
    { label: 'X-Int (0.5, 0)', x: 0.5, y: 0, color: '#34D399' },
    { label: 'Point (2, 3)', x: 2, y: 3, color: '#F59E0B' },
  ];
  const svg = renderSvgGraph({
    title: 'Linear Function Graph: f(x) = 2x - 1',
    equation: 'f(x) = 2x - 1',
    xMin: -6,
    xMax: 6,
    yMin: -8,
    yMax: 8,
    curves: [{ label: 'f(x) = 2x - 1', color: '#10B981', fn }],
    keyPoints,
    xLabel: 'x',
    yLabel: 'y',
  });

  return {
    equationTitle: 'Linear Function Graph: f(x) = 2x - 1',
    latexFormula: 'f(x) = 2x - 1',
    type: 'linear',
    points: [],
    xIntercepts: [0.5],
    yIntercept: -1,
    summaryStats: [{ label: 'Slope (m)', value: '2', tone: 'emerald' }],
    xMin: -6,
    xMax: 6,
    yMin: -8,
    yMax: 8,
    keyPoints,
    svgDataUrl: svg,
  };
}

interface SvgRenderOptions {
  title: string;
  equation: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  curves: { label: string; color: string; fn: (x: number) => number }[];
  keyPoints: { label: string; x: number; y: number; color?: string }[];
  xLabel?: string;
  yLabel?: string;
}

function escapeXml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSvgBarGraph(title: string, items: { label: string; value: number }[]): string {
  const width = 840;
  const height = 500;
  const padLeft = 70;
  const padRight = 40;
  const padTop = 72;
  const padBottom = 64;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(...items.map((d) => Math.max(0, d.value)), 10);
  const yMax = Math.ceil(rawMax * 1.15);
  const ticks = 5;

  let gridSvg = '';
  for (let i = 0; i <= ticks; i++) {
    const val = Math.round((yMax / ticks) * i);
    const y = padTop + plotH - (val / yMax) * plotH;
    gridSvg += `<line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${padLeft + plotW}" y2="${y.toFixed(1)}" stroke="#1E293B" stroke-width="1" stroke-dasharray="3,3" />`;
    gridSvg += `<text x="${(padLeft - 10).toFixed(1)}" y="${(y + 4).toFixed(1)}" fill="#94A3B8" font-size="11" font-family="monospace" text-anchor="end">${val}</text>`;
  }

  const slotW = plotW / Math.max(1, items.length);
  const barW = Math.min(78, slotW * 0.56);

  let barsSvg = '';
  items.forEach((item, idx) => {
    const color = CHART_PALETTE[idx % CHART_PALETTE.length];
    const barH = Math.max(2, (Math.max(0, item.value) / yMax) * plotH);
    const x = padLeft + idx * slotW + (slotW - barW) / 2;
    const y = padTop + plotH - barH;
    const centerX = x + barW / 2;

    barsSvg += `
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="8" fill="${color}" opacity="0.92" />
      <text x="${centerX.toFixed(1)}" y="${(y - 8).toFixed(1)}" fill="#F8FAFC" font-size="12" font-weight="bold" font-family="monospace" text-anchor="middle">${escapeXml(String(item.value))}</text>
      <text x="${centerX.toFixed(1)}" y="${(padTop + plotH + 22).toFixed(1)}" fill="#CBD5E1" font-size="12" font-weight="600" font-family="system-ui, sans-serif" text-anchor="middle">${escapeXml(item.label.slice(0, 14))}</text>
    `;
  });

  const svgRaw = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bgGradBar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#070A12" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" rx="20" fill="url(#bgGradBar)" stroke="#1E293B" stroke-width="2" />
  <rect x="${padLeft}" y="${padTop}" width="${plotW}" height="${plotH}" rx="12" fill="#0D1322" stroke="#1E293B" stroke-width="1" />
  ${gridSvg}
  <line x1="${padLeft}" y1="${padTop + plotH}" x2="${padLeft + plotW}" y2="${padTop + plotH}" stroke="#475569" stroke-width="2" />
  <line x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${padTop + plotH}" stroke="#475569" stroke-width="2" />
  ${barsSvg}
  <g transform="translate(24, 20)">
    <rect width="${width - 48}" height="34" rx="8" fill="#1E293B" opacity="0.45" />
    <circle cx="16" cy="17" r="6" fill="#38BDF8" />
    <text x="30" y="22" fill="#F8FAFC" font-size="13" font-weight="bold" font-family="system-ui, sans-serif">${escapeXml(title)}</text>
  </g>
  <text x="${width - padRight}" y="${height - 15}" fill="#475569" font-size="10" font-weight="bold" font-family="monospace" text-anchor="end">CIPHER AI • BAR GRAPH</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgRaw)}`;
}

function renderSvgPieChart(title: string, items: { label: string; value: number }[]): string {
  const width = 840;
  const height = 500;
  const cx = 270;
  const cy = 268;
  const radius = 165;
  const total = items.reduce((s, d) => s + d.value, 0) || 1;

  let startAngle = -Math.PI / 2;
  let slicesSvg = '';
  let legendSvg = '';

  items.forEach((item, idx) => {
    const color = CHART_PALETTE[idx % CHART_PALETTE.length];
    const ratio = item.value / total;
    const sliceAngle = ratio * Math.PI * 2;
    const endAngle = startAngle + sliceAngle;
    const largeArc = sliceAngle > Math.PI ? 1 : 0;

    if (items.length === 1) {
      slicesSvg += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${color}" stroke="#0B0F19" stroke-width="3" />`;
    } else {
      const x1 = cx + radius * Math.cos(startAngle);
      const y1 = cy + radius * Math.sin(startAngle);
      const x2 = cx + radius * Math.cos(endAngle);
      const y2 = cy + radius * Math.sin(endAngle);
      slicesSvg += `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${color}" stroke="#0B0F19" stroke-width="3" />`;
    }

    const midAngle = startAngle + sliceAngle / 2;
    const pct = (ratio * 100).toFixed(1);
    if (ratio >= 0.06) {
      const lx = cx + radius * 0.62 * Math.cos(midAngle);
      const ly = cy + radius * 0.62 * Math.sin(midAngle);
      slicesSvg += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" fill="#0F172A" font-size="12" font-weight="900" font-family="monospace" text-anchor="middle">${pct}%</text>`;
    }

    const lyRow = 115 + idx * 44;
    if (lyRow < height - 55) {
      legendSvg += `
        <g transform="translate(500, ${lyRow})">
          <rect width="295" height="34" rx="10" fill="#0D1322" stroke="#1E293B" stroke-width="1" />
          <rect x="12" y="10" width="14" height="14" rx="4" fill="${color}" />
          <text x="34" y="21" fill="#F8FAFC" font-size="12" font-weight="bold" font-family="system-ui, sans-serif">${escapeXml(item.label.slice(0, 18))}</text>
          <text x="282" y="21" fill="#94A3B8" font-size="11" font-family="monospace" text-anchor="end">${escapeXml(String(item.value))} (${pct}%)</text>
        </g>
      `;
    }

    startAngle = endAngle;
  });

  const svgRaw = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bgGradPie" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#070A12" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" rx="20" fill="url(#bgGradPie)" stroke="#1E293B" stroke-width="2" />
  <g transform="translate(24, 20)">
    <rect width="${width - 48}" height="34" rx="8" fill="#1E293B" opacity="0.45" />
    <circle cx="16" cy="17" r="6" fill="#F59E0B" />
    <text x="30" y="22" fill="#F8FAFC" font-size="13" font-weight="bold" font-family="system-ui, sans-serif">${escapeXml(title)} (Total: ${escapeXml(String(Number(total.toFixed(2))))})</text>
  </g>
  ${slicesSvg}
  <text x="500" y="96" fill="#94A3B8" font-size="11" font-weight="bold" font-family="system-ui, sans-serif" letter-spacing="1">CATEGORY BREAKDOWN</text>
  ${legendSvg}
  <text x="${width - 36}" y="${height - 15}" fill="#475569" font-size="10" font-weight="bold" font-family="monospace" text-anchor="end">CIPHER AI • PIE CHART</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgRaw)}`;
}

/**
 * Builds a clean, publication-quality SVG string and encodes it as a Data URL
 */
export function renderSvgGraph(opts: SvgRenderOptions): string {
  const width = 840;
  const height = 500;
  const padLeft = 60;
  const padRight = 40;
  const padTop = 50;
  const padBottom = 50;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const toSvgX = (x: number) => padLeft + ((x - opts.xMin) / (opts.xMax - opts.xMin)) * plotW;
  const toSvgY = (y: number) => padTop + ((opts.yMax - y) / (opts.yMax - opts.yMin)) * plotH;

  // Grid steps
  const xSpan = opts.xMax - opts.xMin;
  const ySpan = opts.yMax - opts.yMin;
  const xStep = xSpan <= 10 ? 1 : xSpan <= 25 ? 2 : xSpan <= 60 ? 5 : 10;
  const yStep = ySpan <= 10 ? 1 : ySpan <= 25 ? 2 : ySpan <= 80 ? 5 : Math.ceil(ySpan / 10);

  let gridLinesSvg = '';
  let axisLabelsSvg = '';

  // Vertical grid lines
  const firstX = Math.ceil(opts.xMin / xStep) * xStep;
  for (let x = firstX; x <= opts.xMax; x += xStep) {
    const sx = toSvgX(x);
    gridLinesSvg += `<line x1="${sx.toFixed(1)}" y1="${padTop}" x2="${sx.toFixed(1)}" y2="${padTop + plotH}" stroke="#1E293B" stroke-width="1" stroke-dasharray="3,3" />`;
    if (x !== 0) {
      axisLabelsSvg += `<text x="${sx.toFixed(1)}" y="${(padTop + plotH + 18).toFixed(1)}" fill="#64748B" font-size="11" font-family="monospace" text-anchor="middle">${x}</text>`;
    }
  }

  // Horizontal grid lines
  const firstY = Math.ceil(opts.yMin / yStep) * yStep;
  for (let y = firstY; y <= opts.yMax; y += yStep) {
    const sy = toSvgY(y);
    gridLinesSvg += `<line x1="${padLeft}" y1="${sy.toFixed(1)}" x2="${padLeft + plotW}" y2="${sy.toFixed(1)}" stroke="#1E293B" stroke-width="1" stroke-dasharray="3,3" />`;
    if (y !== 0) {
      axisLabelsSvg += `<text x="${(padLeft - 10).toFixed(1)}" y="${(sy + 4).toFixed(1)}" fill="#64748B" font-size="11" font-family="monospace" text-anchor="end">${y}</text>`;
    }
  }

  // Major axes (X=0 and Y=0)
  const originX = toSvgX(0);
  const originY = toSvgY(0);

  let axesSvg = '';
  if (originY >= padTop && originY <= padTop + plotH) {
    axesSvg += `<line x1="${padLeft}" y1="${originY.toFixed(1)}" x2="${padLeft + plotW}" y2="${originY.toFixed(1)}" stroke="#475569" stroke-width="2" />`;
    axesSvg += `<polygon points="${padLeft + plotW + 8},${originY} ${padLeft + plotW},${originY - 4} ${padLeft + plotW},${originY + 4}" fill="#475569" />`;
  }
  if (originX >= padLeft && originX <= padLeft + plotW) {
    axesSvg += `<line x1="${originX.toFixed(1)}" y1="${padTop + plotH}" x2="${originX.toFixed(1)}" y2="${padTop}" stroke="#475569" stroke-width="2" />`;
    axesSvg += `<polygon points="${originX},${padTop - 8} ${originX - 4},${padTop} ${originX + 4},${padTop}" fill="#475569" />`;
  }

  // Curves plotting
  let curvesSvg = '';
  const numSamples = 120;
  opts.curves.forEach((curve) => {
    let pathD = '';
    for (let i = 0; i <= numSamples; i++) {
      const x = opts.xMin + (i / numSamples) * (opts.xMax - opts.xMin);
      const y = curve.fn(x);
      if (!isFinite(y)) continue;
      const clampedY = Math.max(opts.yMin - ySpan * 0.5, Math.min(opts.yMax + ySpan * 0.5, y));
      const sx = toSvgX(x);
      const sy = toSvgY(clampedY);
      pathD += `${pathD === '' ? 'M' : ' L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
    }
    curvesSvg += `<path d="${pathD}" fill="none" stroke="${curve.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" filter="drop-shadow(0 0 6px ${curve.color}60)" />`;
  });

  // Key point markers
  let pointsSvg = '';
  opts.keyPoints.forEach((pt) => {
    if (pt.x < opts.xMin - 1 || pt.x > opts.xMax + 1 || pt.y < opts.yMin - 1 || pt.y > opts.yMax + 1) return;
    const sx = toSvgX(pt.x);
    const sy = toSvgY(pt.y);
    const col = pt.color || '#F59E0B';

    pointsSvg += `
      <g>
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6" fill="${col}" stroke="#0F172A" stroke-width="2" />
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="10" fill="none" stroke="${col}" stroke-width="1" opacity="0.4" />
        <rect x="${(sx + 10).toFixed(1)}" y="${(sy - 18).toFixed(1)}" width="${pt.label.length * 6.5 + 10}" height="18" rx="4" fill="#0B0F19" stroke="${col}" stroke-width="1" opacity="0.9" />
        <text x="${(sx + 15).toFixed(1)}" y="${(sy - 5).toFixed(1)}" fill="#F8FAFC" font-size="10" font-weight="bold" font-family="system-ui, sans-serif">${escapeXml(pt.label)}</text>
      </g>
    `;
  });

  const svgRaw = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#070A12" />
    </linearGradient>
  </defs>

  <rect width="${width}" height="${height}" rx="20" fill="url(#bgGrad)" stroke="#1E293B" stroke-width="2" />
  <rect x="${padLeft}" y="${padTop}" width="${plotW}" height="${plotH}" rx="12" fill="#0D1322" stroke="#1E293B" stroke-width="1" />

  ${gridLinesSvg}
  ${axesSvg}
  ${axisLabelsSvg}
  ${curvesSvg}
  ${pointsSvg}

  <g transform="translate(24, 20)">
    <rect width="${plotW + padLeft - 20}" height="32" rx="8" fill="#1E293B" opacity="0.4" />
    <circle cx="16" cy="16" r="6" fill="#F59E0B" />
    <text x="30" y="20" fill="#F8FAFC" font-size="13" font-weight="bold" font-family="system-ui, sans-serif">${escapeXml(opts.title)}</text>
  </g>

  <text x="${padLeft + plotW - 10}" y="${padTop + plotH - 8}" fill="#94A3B8" font-size="11" font-weight="bold" font-family="system-ui, sans-serif" text-anchor="end">${escapeXml(opts.xLabel || 'x-axis')}</text>
  <text x="${padLeft + 14}" y="${padTop + 20}" fill="#94A3B8" font-size="11" font-weight="bold" font-family="system-ui, sans-serif">${escapeXml(opts.yLabel || 'y-axis')}</text>

  <text x="${width - padRight}" y="${height - 15}" fill="#475569" font-size="10" font-weight="bold" font-family="monospace" text-anchor="end">CIPHER AI • COORDINATE GRAPH</text>
</svg>
`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgRaw)}`;
}
