import { useEffect, useMemo, useState } from 'react';

export const bs = (n: number) => `${n.toLocaleString('es-BO', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} Bs`;

export function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const code = (prefix: string, seed: string) => `${prefix}-${hash(seed).toString(36).toUpperCase().slice(0, 5)}`;

/** useState persisted in localStorage. Fails silently if storage is unavailable. */
export function useStored<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  const [value, setValue] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); if (raw) return JSON.parse(raw) as T; } catch {}
    return initial;
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }, [key, value]);
  const reset = () => { try { localStorage.removeItem(key); } catch {} setValue(initial); };
  return [value, setValue, reset];
}

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const parseIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtDate = (s: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) => parseIso(s).toLocaleDateString('es-BO', opts);

/** Bolivian mobile numbers: 8 digits starting with 6 or 7. */
export const validPhone = (p: string) => /^[67]\d{7}$/.test(p.replace(/\s|-/g, ''));

/** A decorative QR-looking pattern. NOT scannable: it only illustrates the payment step of the demo. */
export function QrCode({ value, size = 190, fg = '#111', bg = '#fff' }: { value: string; size?: number; fg?: string; bg?: string }) {
  const N = 25;
  const cells = useMemo(() => {
    let s = hash(value) || 1;
    const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    const g: boolean[][] = Array.from({ length: N }, () => Array.from({ length: N }, () => rnd() > 0.52));
    const finder = (ox: number, oy: number) => {
      for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) {
        const px = ox + x, py = oy + y;
        if (px < 0 || py < 0 || px >= N || py >= N) continue;
        const edge = x === 0 || x === 6 || y === 0 || y === 6, core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        g[py][px] = x >= 0 && x <= 6 && y >= 0 && y <= 6 && (edge || core);
      }
    };
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
    return g;
  }, [value]);
  const rects: string[] = [];
  cells.forEach((row, y) => row.forEach((on, x) => { if (on) rects.push(`M${x},${y}h1v1h-1z`); }));
  return (
    <svg role="img" aria-label="Código QR de demostración (no escaneable)" width={size} height={size} viewBox={`-2 -2 ${N + 4} ${N + 4}`} shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={N + 4} height={N + 4} fill={bg} />
      <path d={rects.join('')} fill={fg} />
    </svg>
  );
}

export function useCountdown(seconds: number, active: boolean) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => { if (!active) { setLeft(seconds); return; } const t = setInterval(() => setLeft(l => Math.max(0, l - 1)), 1000); return () => clearInterval(t); }, [active, seconds]);
  return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
}

export function Toast({ msg }: { msg: string }) {
  return <div className="toast" role="status" aria-live="polite">{msg && <span>{msg}</span>}</div>;
}
export function useToast(): [string, (m: string) => void] {
  const [msg, setMsg] = useState('');
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 2600); return () => clearTimeout(t); }, [msg]);
  return [msg, setMsg];
}
