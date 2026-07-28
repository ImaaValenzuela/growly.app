export const CATEGORY_PALETTE = ['#409cff', '#34d17a', '#e0b23d', '#a78bfa', '#ff6259', '#2dd4bf', '#f472b6', '#818cf8', '#fb923c', '#4ade80', '#c084fc', '#38bdf8'];

export function colorForCategory(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return CATEGORY_PALETTE[hash % CATEGORY_PALETTE.length];
}
