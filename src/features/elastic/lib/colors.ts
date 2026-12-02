// 等色线条纹色板：黑场偏振下典型的色阶循环（周期重复是核心歧义来源）
const STOPS: [number, [number, number, number]][] = [
  [0.0, [18, 16, 22]],
  [0.12, [58, 24, 66]],
  [0.24, [132, 38, 84]],
  [0.37, [214, 84, 62]],
  [0.5, [236, 168, 58]],
  [0.62, [138, 206, 74]],
  [0.75, [52, 196, 196]],
  [0.88, [64, 96, 214]],
  [1.0, [18, 16, 22]],
];

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function fringeColor(fraction: number, alpha = 1): string {
  const t = ((fraction % 1) + 1) % 1;
  let i = 0;
  while (i < STOPS.length - 1 && STOPS[i + 1][0] < t) i += 1;
  const [t0, c0] = STOPS[i];
  const [t1, c1] = STOPS[Math.min(i + 1, STOPS.length - 1)];
  const k = t1 === t0 ? 0 : (t - t0) / (t1 - t0);
  const r = Math.round(c0[0] + (c1[0] - c0[0]) * k);
  const g = Math.round(c0[1] + (c1[1] - c0[1]) * k);
  const b = Math.round(c0[2] + (c1[2] - c0[2]) * k);
  return alpha >= 1
    ? `rgb(${r},${g},${b})`
    : `rgba(${r},${g},${b},${alpha})`;
}

export function orderLabel(order: number) {
  return `N=${order.toFixed(2)}（第 ${Math.floor(order)} 级之后 ${(order % 1).toFixed(2)} 周）`;
}
