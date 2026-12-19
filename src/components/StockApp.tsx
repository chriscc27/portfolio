import { useEffect, useMemo, useRef, useState } from 'react';
import { QrCode, Toast, addDays, bs, hash, iso, useStored, useToast } from './lib';

type Prod = { id: string; sku: string; name: string; cat: string; cost: number; price: number; stock: number; min: number; supplier: string; exp?: string };
type MoveType = 'entrada' | 'salida' | 'ajuste' | 'venta';
type Move = { id: string; at: string; pid: string; type: MoveType; qty: number; note: string };
type Sale = { id: string; code: string; at: string; lines: { pid: string; qty: number; price: number }[]; total: number; pay: 'efectivo' | 'qr' | 'tarjeta'; client: string; nit: string };
type Store = { products: Prod[]; moves: Move[]; sales: Sale[] };

const CATS = ['Abarrotes', 'Lácteos', 'Bebidas', 'Andino', 'Limpieza', 'Frescos'];
const SUPPLIERS = ['Distribuidora Andina', 'Lácteos del Valle', 'Bebidas Altiplano', 'Proveedor Yungas', 'Importadora Sur'];
const HISTORY = [980, 1240, 860, 1510, 1320, 1890]; // ventas de los 6 días anteriores (datos de ejemplo)
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const D = (n: number) => iso(addDays(new Date(), n));
const seedProducts = (): Prod[] => [
  { id: 'p1', sku: 'ABA-001', name: 'Arroz extra 1 kg', cat: 'Abarrotes', cost: 8.5, price: 11, stock: 48, min: 15, supplier: SUPPLIERS[0] },
  { id: 'p2', sku: 'ABA-002', name: 'Fideo tallarín 400 g', cat: 'Abarrotes', cost: 4.2, price: 6, stock: 62, min: 20, supplier: SUPPLIERS[0] },
  { id: 'p3', sku: 'ABA-003', name: 'Aceite vegetal 900 ml', cat: 'Abarrotes', cost: 16, price: 21, stock: 9, min: 12, supplier: SUPPLIERS[0] },
  { id: 'p4', sku: 'ABA-004', name: 'Azúcar 1 kg', cat: 'Abarrotes', cost: 6.5, price: 8.5, stock: 40, min: 15, supplier: SUPPLIERS[0] },
  { id: 'p5', sku: 'AND-001', name: 'Quinua real 500 g', cat: 'Andino', cost: 18, price: 25, stock: 12, min: 8, supplier: SUPPLIERS[3] },
  { id: 'p6', sku: 'AND-002', name: 'Chuño bolsa 500 g', cat: 'Andino', cost: 9, price: 13, stock: 18, min: 8, supplier: SUPPLIERS[3] },
  { id: 'p7', sku: 'AND-003', name: 'Harina de maíz 1 kg', cat: 'Andino', cost: 7, price: 10, stock: 0, min: 6, supplier: SUPPLIERS[3] },
  { id: 'p8', sku: 'LAC-001', name: 'Leche entera 1 L', cat: 'Lácteos', cost: 6.8, price: 8.5, stock: 3, min: 12, supplier: SUPPLIERS[1], exp: D(6) },
  { id: 'p9', sku: 'LAC-002', name: 'Yogurt batido 1 L', cat: 'Lácteos', cost: 11, price: 15, stock: 14, min: 8, supplier: SUPPLIERS[1], exp: D(9) },
  { id: 'p10', sku: 'LAC-003', name: 'Queso criollo 500 g', cat: 'Lácteos', cost: 24, price: 32, stock: 7, min: 5, supplier: SUPPLIERS[1], exp: D(20) },
  { id: 'p11', sku: 'BEB-001', name: 'Gaseosa cola 2 L', cat: 'Bebidas', cost: 9.5, price: 13, stock: 36, min: 12, supplier: SUPPLIERS[2] },
  { id: 'p12', sku: 'BEB-002', name: 'Agua mineral 2 L', cat: 'Bebidas', cost: 4, price: 6, stock: 28, min: 12, supplier: SUPPLIERS[2] },
  { id: 'p13', sku: 'BEB-003', name: 'Jugo de durazno 1 L', cat: 'Bebidas', cost: 8, price: 11, stock: 20, min: 8, supplier: SUPPLIERS[2] },
  { id: 'p14', sku: 'LIM-001', name: 'Detergente 1 kg', cat: 'Limpieza', cost: 17, price: 23, stock: 16, min: 6, supplier: SUPPLIERS[4] },
  { id: 'p15', sku: 'LIM-002', name: 'Papel higiénico x4', cat: 'Limpieza', cost: 10, price: 14, stock: 5, min: 10, supplier: SUPPLIERS[4] },
  { id: 'p16', sku: 'FRE-001', name: 'Huevos maple 30', cat: 'Frescos', cost: 24, price: 30, stock: 11, min: 6, supplier: SUPPLIERS[0], exp: D(12) },
  { id: 'p17', sku: 'FRE-002', name: 'Papa imilla 1 kg', cat: 'Frescos', cost: 5, price: 7, stock: 55, min: 20, supplier: SUPPLIERS[3] },
  { id: 'p18', sku: 'FRE-003', name: 'Pan de batalla x6', cat: 'Frescos', cost: 6, price: 9, stock: 22, min: 10, supplier: SUPPLIERS[0], exp: D(2) },
];
const seed = (): Store => {
  const now = new Date();
  const at = (h: number, m: number) => { const d = new Date(now); d.setHours(h, m, 0, 0); return d.toISOString(); };
  return {
    products: seedProducts(),
    moves: [
      { id: 'm1', at: at(8, 5), pid: 'p11', type: 'entrada', qty: 24, note: 'Reposición semanal · Bebidas Altiplano' },
      { id: 'm2', at: at(9, 30), pid: 'p18', type: 'ajuste', qty: -2, note: 'Pan aplastado en el traslado' },
      { id: 'm3', at: at(10, 10), pid: 'p3', type: 'salida', qty: 3, note: 'Consumo interno' },
    ],
    sales: [
      { id: 's1', code: 'V-00041', at: at(9, 12), lines: [{ pid: 'p1', qty: 2, price: 11 }, { pid: 'p4', qty: 1, price: 8.5 }], total: 30.5, pay: 'efectivo', client: 'Consumidor final', nit: '' },
      { id: 's2', code: 'V-00042', at: at(10, 45), lines: [{ pid: 'p8', qty: 2, price: 8.5 }, { pid: 'p18', qty: 1, price: 9 }], total: 26, pay: 'qr', client: 'Consumidor final', nit: '' },
    ],
  };
};

type Status = 'Agotado' | 'Stock bajo' | 'Por vencer' | 'Normal';
const daysTo = (d?: string) => d ? Math.ceil((new Date(d + 'T00:00:00').getTime() - new Date(iso(new Date()) + 'T00:00:00').getTime()) / 864e5) : null;
const statusOf = (p: Prod): Status => p.stock === 0 ? 'Agotado' : p.stock <= p.min ? 'Stock bajo' : (daysTo(p.exp) ?? 99) <= 14 ? 'Por vencer' : 'Normal';
const hhmm = (s: string) => new Date(s).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false });
const isToday = (s: string) => iso(new Date(s)) === iso(new Date());
const nextCode = (prefix: string, n: number) => `${prefix}-${String(n).padStart(5, '0')}`;

type View = 'panel' | 'caja' | 'productos' | 'movimientos' | 'reportes';
const NAV: { id: View; label: string; icon: string }[] = [
  { id: 'panel', label: 'Panel', icon: '▦' }, { id: 'caja', label: 'Caja', icon: '◉' }, { id: 'productos', label: 'Productos', icon: '▤' }, { id: 'movimientos', label: 'Movimientos', icon: '⇄' }, { id: 'reportes', label: 'Reportes', icon: '◔' },
];

export default function StockApp() {
  const [st, setSt, reset] = useStored<Store>('stockpro-v2', seed());
  const [view, setView] = useState<View>('panel');
  const [toast, say] = useToast();
  const byId = useMemo(() => Object.fromEntries(st.products.map(p => [p.id, p])) as Record<string, Prod>, [st.products]);
  const todaySales = st.sales.filter(s => isToday(s.at));
  const salesToday = todaySales.reduce((a, s) => a + s.total, 0);
  const alerts = st.products.filter(p => statusOf(p) !== 'Normal');
  const invValue = st.products.reduce((a, p) => a + p.stock * p.cost, 0);

  const addMove = (m: Omit<Move, 'id' | 'at'>) => ({ ...m, id: crypto.randomUUID(), at: new Date().toISOString() });
  function applyMove(pid: string, type: MoveType, qty: number, note: string) {
    setSt(s => ({ ...s, products: s.products.map(p => p.id === pid ? { ...p, stock: Math.max(0, p.stock + (type === 'entrada' ? qty : type === 'ajuste' ? qty : -qty)) } : p), moves: [addMove({ pid, type, qty: type === 'salida' || type === 'venta' ? -qty : qty, note }), ...s.moves] }));
  }
  function sell(lines: Sale['lines'], pay: Sale['pay'], client: string, nit: string): Sale {
    const total = lines.reduce((a, l) => a + l.price * l.qty, 0);
    const sale: Sale = { id: crypto.randomUUID(), code: nextCode('V', 41 + st.sales.length), at: new Date().toISOString(), lines, total, pay, client, nit };
    setSt(s => ({
      ...s, sales: [...s.sales, sale],
      products: s.products.map(p => { const l = lines.find(x => x.pid === p.id); return l ? { ...p, stock: p.stock - l.qty } : p; }),
      moves: [...lines.map(l => addMove({ pid: l.pid, type: 'venta', qty: -l.qty, note: `Venta ${sale.code}` })), ...s.moves],
    }));
    return sale;
  }

  return (
    <div className="sp">
      <aside className="sp-side">
        <div className="sp-brand"><b>stock<i>pro</i></b><small>Minimarket El Altiplano</small></div>
        <nav aria-label="Módulos">{NAV.map(n => <button key={n.id} aria-current={view === n.id ? 'page' : undefined} onClick={() => setView(n.id)}><span aria-hidden="true">{n.icon}</span>{n.label}{n.id === 'panel' && alerts.length > 0 && <em>{alerts.length}</em>}</button>)}</nav>
        <div className="sp-side-foot"><p>Rol: Administrador<br />Sucursal: Sopocachi</p><button onClick={() => { reset(); say('Datos de ejemplo restablecidos'); }}>Restablecer datos</button></div>
      </aside>
      <main className="sp-main">
        <header className="sp-top"><h1>{NAV.find(n => n.id === view)!.label}</h1><p className="sp-date">{new Date().toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' }).replace(' De ', ' de ')}</p></header>
        {view === 'panel' && <Panel st={st} byId={byId} salesToday={salesToday} nToday={todaySales.length} invValue={invValue} alerts={alerts} go={setView} />}
        {view === 'caja' && <Caja st={st} sell={sell} say={say} />}
        {view === 'productos' && <Productos st={st} setSt={setSt} say={say} />}
        {view === 'movimientos' && <Movimientos st={st} byId={byId} apply={applyMove} say={say} />}
        {view === 'reportes' && <Reportes st={st} byId={byId} salesToday={salesToday} />}
      </main>
      <nav className="sp-tabs" aria-label="Módulos">{NAV.map(n => <button key={n.id} aria-current={view === n.id ? 'page' : undefined} onClick={() => setView(n.id)}><span aria-hidden="true">{n.icon}</span>{n.label}</button>)}</nav>
      <Toast msg={toast} />
    </div>
  );
}

/* ---------- gráficos ---------- */
function Bars({ data, labels, height = 160, money = true, label }: { data: number[]; labels: string[]; height?: number; money?: boolean; label: string }) {
  const max = Math.max(...data, 1);
  return <figure className="sp-chart" aria-label={label}>
    <div className="sp-bars" style={{ height }}>{data.map((v, i) => <div key={i} className="sp-bar"><span className="sp-bar-v">{money ? Math.round(v).toLocaleString('es-BO') : v}</span><i style={{ height: `${(v / max) * 100}%`, animationDelay: `${i * 60}ms` }} data-today={i === data.length - 1} /><small>{labels[i]}</small></div>)}</div>
  </figure>;
}

/* ---------- Panel ---------- */
function Panel({ st, byId, salesToday, nToday, invValue, alerts, go }: { st: Store; byId: Record<string, Prod>; salesToday: number; nToday: number; invValue: number; alerts: Prod[]; go: (v: View) => void }) {
  const today = new Date().getDay();
  const labels = Array.from({ length: 7 }, (_, i) => DAYS[(today - 6 + i + 7) % 7]);
  const series = [...HISTORY, salesToday];
  const low = alerts.filter(a => ['Agotado', 'Stock bajo'].includes(statusOf(a))).length;
  return <div className="sp-grid">
    <section className="sp-kpis" aria-label="Indicadores">
      <div className="sp-kpi"><small>Ventas de hoy</small><b>{bs(salesToday)}</b><span>{nToday} tickets</span></div>
      <div className="sp-kpi"><small>Ticket promedio</small><b>{nToday ? bs(Math.round((salesToday / nToday) * 10) / 10) : '—'}</b><span>por venta</span></div>
      <div className="sp-kpi"><small>Valor del inventario</small><b>{bs(Math.round(invValue))}</b><span>a precio de costo</span></div>
      <div className="sp-kpi warn"><small>Productos por atender</small><b>{low}</b><span>agotados o con stock bajo</span></div>
    </section>
    <section className="sp-card span2"><h2>Ventas · últimos 7 días</h2><Bars data={series} labels={labels} label="Ventas de los últimos 7 días en bolivianos" height={250} /></section>
    <section className="sp-card"><h2>Alertas</h2>
      {alerts.length === 0 ? <p className="sp-empty">Todo en orden.</p> : <ul className="sp-alerts">{alerts.slice(0, 7).map(p => <li key={p.id}><span className={`sp-pill s-${statusOf(p).replace(' ', '')}`}>{statusOf(p)}</span><div><b>{p.name}</b><small>{p.stock} u. · mín. {p.min}{p.exp ? ` · vence en ${daysTo(p.exp)} d` : ''}</small></div></li>)}</ul>}
      <button className="sp-link" onClick={() => go('movimientos')}>Registrar reposición →</button></section>
    <section className="sp-card span3"><h2>Últimos movimientos</h2>
      <ul className="sp-feed">{st.moves.slice(0, 6).map(m => <li key={m.id}><time>{hhmm(m.at)}</time><span className={`sp-pill t-${m.type}`}>{m.type}</span><b>{byId[m.pid]?.name ?? 'Producto eliminado'}</b><em className={m.qty < 0 ? 'neg' : 'pos'}>{m.qty > 0 ? '+' : ''}{m.qty}</em><small>{m.note}</small></li>)}</ul></section>
  </div>;
}

/* ---------- Caja ---------- */
type CartLine = { pid: string; qty: number };
function Caja({ st, sell, say }: { st: Store; sell: (l: Sale['lines'], p: Sale['pay'], c: string, n: string) => Sale; say: (m: string) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Todos');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [pay, setPay] = useState<Sale['pay']>('efectivo');
  const [cash, setCash] = useState('');
  const [nit, setNit] = useState('');
  const [razon, setRazon] = useState('');
  const [paidQr, setPaidQr] = useState(false);
  const [err, setErr] = useState('');
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const scan = useRef<HTMLInputElement>(null);
  const byId = Object.fromEntries(st.products.map(p => [p.id, p])) as Record<string, Prod>;
  const list = st.products.filter(p => (cat === 'Todos' || p.cat === cat) && `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()));
  const total = cart.reduce((a, l) => a + byId[l.pid].price * l.qty, 0);
  const given = Number(cash);

  function add(p: Prod) {
    setErr('');
    if (p.stock === 0) return setErr(`${p.name} está agotado.`);
    setCart(c => { const ex = c.find(l => l.pid === p.id); if (ex) { if (ex.qty >= p.stock) { setErr(`Solo hay ${p.stock} unidades de ${p.name}.`); return c; } return c.map(l => l.pid === p.id ? { ...l, qty: l.qty + 1 } : l); } return [...c, { pid: p.id, qty: 1 }]; });
  }
  const step = (pid: string, d: number) => setCart(c => c.flatMap(l => { if (l.pid !== pid) return [l]; const n = Math.min(byId[pid].stock, l.qty + d); return n <= 0 ? [] : [{ ...l, qty: n }]; }));
  function scanSku(e: React.FormEvent) {
    e.preventDefault(); const v = q.trim().toLowerCase(); const p = st.products.find(x => x.sku.toLowerCase() === v);
    if (p) { add(p); setQ(''); } else if (list.length === 1) { add(list[0]); setQ(''); } else setErr('No hay un producto con ese código exacto.');
  }
  function charge() {
    setErr('');
    if (!cart.length) return setErr('Agrega productos a la venta.');
    if (nit && (!/^\d{5,12}$/.test(nit) || razon.trim().length < 2)) return setErr('Para factura: NIT/CI de 5 a 12 dígitos y razón social.');
    if (pay === 'efectivo' && given < total) return setErr('El efectivo recibido es menor al total.');
    if (pay === 'qr' && !paidQr) return setErr('Confirma que el QR fue pagado.');
    const sale = sell(cart.map(l => ({ pid: l.pid, qty: l.qty, price: byId[l.pid].price })), pay, nit ? razon.trim() : 'Consumidor final', nit);
    setReceipt(sale); setCart([]); setCash(''); setNit(''); setRazon(''); setPaidQr(false); say(`Venta ${sale.code} registrada`);
  }

  return <div className="sp-caja">
    <section className="sp-card">
      <form className="sp-scan" onSubmit={scanSku}><input ref={scan} value={q} onChange={e => { setQ(e.target.value); setErr(''); }} placeholder="Buscar o escanear código (ej. ABA-001) y Enter" aria-label="Buscar producto o escanear código" /></form>
      <div className="sp-chips" role="group" aria-label="Categorías">{['Todos', ...CATS].map(c => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      <ul className="sp-pos">{list.map(p => <li key={p.id}><button disabled={p.stock === 0} onClick={() => add(p)} aria-label={`Agregar ${p.name}, ${bs(p.price)}, ${p.stock} en stock`}><b>{p.name}</b><span>{bs(p.price)}</span><small>{p.stock === 0 ? 'Agotado' : `${p.stock} en stock`}</small></button></li>)}</ul>
      {list.length === 0 && <p className="sp-empty">Sin resultados.</p>}
    </section>
    <section className="sp-card sp-ticket" aria-label="Venta actual">
      <h2>Venta actual</h2>
      {cart.length === 0 ? <p className="sp-empty">Toca un producto para agregarlo.</p> : <ul className="sp-cartl">{cart.map(l => <li key={l.pid}><div><b>{byId[l.pid].name}</b><small>{bs(byId[l.pid].price)} c/u</small></div><div className="sp-step"><button aria-label={`Quitar uno de ${byId[l.pid].name}`} onClick={() => step(l.pid, -1)}>−</button><output>{l.qty}</output><button aria-label={`Agregar uno de ${byId[l.pid].name}`} onClick={() => step(l.pid, 1)}>+</button></div><span>{bs(byId[l.pid].price * l.qty)}</span></li>)}</ul>}
      <details className="sp-fact"><summary>Factura con NIT / CI</summary>
        <label>NIT o CI<input value={nit} onChange={e => setNit(e.target.value)} inputMode="numeric" /></label>
        <label>Razón social<input value={razon} onChange={e => setRazon(e.target.value)} /></label></details>
      <div className="sp-seg" role="radiogroup" aria-label="Método de pago">{(['efectivo', 'qr', 'tarjeta'] as const).map(m => <button key={m} role="radio" aria-checked={pay === m} onClick={() => { setPay(m); setErr(''); }}>{m === 'qr' ? 'QR' : m[0].toUpperCase() + m.slice(1)}</button>)}</div>
      {pay === 'efectivo' && <label className="sp-cash">Efectivo recibido (Bs)<input value={cash} onChange={e => setCash(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder={String(Math.ceil(total / 10) * 10 || '')} /><small>{given >= total && total > 0 ? `Cambio: ${bs(Math.round((given - total) * 100) / 100)}` : ' '}</small></label>}
      {pay === 'qr' && total > 0 && <div className="sp-qr"><QrCode value={`stock-${total}-${cart.length}`} size={150} fg="#042f2e" bg="#fff" /><div><b>{bs(total)}</b><small>QR de demostración (no escaneable).</small><label className="sp-chk"><input type="checkbox" checked={paidQr} onChange={e => setPaidQr(e.target.checked)} /> Pago recibido</label></div></div>}
      {pay === 'tarjeta' && <p className="sp-hint">Pasa la tarjeta por el POS bancario (simulado).</p>}
      <div className="sp-total"><span>Total</span><b>{bs(total)}</b></div>
      {err && <p className="sp-err" role="alert">{err}</p>}
      <button className="sp-btn" onClick={charge} disabled={!cart.length}>Cobrar {cart.length ? bs(total) : ''}</button>
    </section>
    {receipt && <Modal title={`Venta ${receipt.code}`} onClose={() => setReceipt(null)}>
      <div className="sp-receipt"><p className="sp-hint">Factura simulada — sin validez tributaria.</p>
        <dl><dt>Cliente</dt><dd>{receipt.client}{receipt.nit && ` · NIT ${receipt.nit}`}</dd><dt>Pago</dt><dd>{receipt.pay.toUpperCase()}</dd><dt>Hora</dt><dd>{hhmm(receipt.at)}</dd><dt>CUF</dt><dd className="mono">{hash(receipt.code).toString(16).toUpperCase().padStart(8, '0')}{hash(receipt.id).toString(16).toUpperCase().slice(0, 8)}</dd></dl>
        <ul>{receipt.lines.map(l => <li key={l.pid}><span>{l.qty} × {byId[l.pid]?.name}</span><b>{bs(l.price * l.qty)}</b></li>)}</ul>
        <div className="sp-total"><span>Total</span><b>{bs(receipt.total)}</b></div>
        <button className="sp-btn" onClick={() => { setReceipt(null); scan.current?.focus(); }}>Nueva venta</button></div>
    </Modal>}
  </div>;
}

/* ---------- Productos ---------- */
function Productos({ st, setSt, say }: { st: Store; setSt: (f: (s: Store) => Store) => void; say: (m: string) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Todos');
  const [status, setStatus] = useState('Todos');
  const [sort, setSort] = useState<{ k: keyof Prod; dir: 1 | -1 }>({ k: 'name', dir: 1 });
  const [edit, setEdit] = useState<Prod | 'new' | null>(null);
  const [del, setDel] = useState<Prod | null>(null);
  const rows = st.products.filter(p => (cat === 'Todos' || p.cat === cat) && (status === 'Todos' || statusOf(p) === status) && `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => { const x = a[sort.k] ?? '', y = b[sort.k] ?? ''; return (x > y ? 1 : x < y ? -1 : 0) * sort.dir; });
  const th = (k: keyof Prod, label: string, right = false) => <th scope="col" className={right ? 'r' : ''} aria-sort={sort.k === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}><button onClick={() => setSort(s => ({ k, dir: s.k === k ? (-s.dir as 1 | -1) : 1 }))}>{label}{sort.k === k ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button></th>;
  function exportCsv() {
    const head = ['SKU', 'Producto', 'Categoría', 'Costo', 'Precio', 'Stock', 'Mínimo', 'Proveedor', 'Vence'];
    const csv = [head, ...st.products.map(p => [p.sku, p.name, p.cat, p.cost, p.price, p.stock, p.min, p.supplier, p.exp ?? ''])].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `inventario-${iso(new Date())}.csv`; a.click(); URL.revokeObjectURL(url); say('Inventario exportado (CSV)');
  }
  return <div className="sp-card">
    <div className="sp-tools">
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por nombre o SKU" aria-label="Buscar producto" />
      <select value={cat} onChange={e => setCat(e.target.value)} aria-label="Categoría"><option>Todos</option>{CATS.map(c => <option key={c}>{c}</option>)}</select>
      <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Estado">{['Todos', 'Normal', 'Stock bajo', 'Por vencer', 'Agotado'].map(c => <option key={c}>{c}</option>)}</select>
      <button className="sp-btn ghost" onClick={exportCsv}>Exportar CSV</button>
      <button className="sp-btn" onClick={() => setEdit('new')}>Agregar producto</button>
    </div>
    <div className="sp-scroll"><table className="sp-table">
      <thead><tr>{th('sku', 'SKU')}{th('name', 'Producto')}{th('cat', 'Categoría')}{th('price', 'Precio', true)}{th('stock', 'Stock', true)}<th scope="col">Estado</th><th scope="col"><span className="sr">Acciones</span></th></tr></thead>
      <tbody>{rows.map(p => <tr key={p.id}><td className="mono">{p.sku}</td><td><b>{p.name}</b><small>{p.supplier}</small></td><td>{p.cat}</td><td className="r">{bs(p.price)}<small>margen {Math.round(((p.price - p.cost) / p.price) * 100)} %</small></td><td className="r"><b>{p.stock}</b><small>mín. {p.min}</small></td><td><span className={`sp-pill s-${statusOf(p).replace(' ', '')}`}>{statusOf(p)}</span></td><td className="acts"><button onClick={() => setEdit(p)} aria-label={`Editar ${p.name}`}>Editar</button><button onClick={() => setDel(p)} aria-label={`Eliminar ${p.name}`}>✕</button></td></tr>)}</tbody>
    </table></div>
    {rows.length === 0 && <p className="sp-empty">Sin productos con esos filtros.</p>}
    {edit && <ProductForm initial={edit === 'new' ? null : edit} all={st.products} onClose={() => setEdit(null)} onSave={p => { setSt(s => ({ ...s, products: edit === 'new' ? [p, ...s.products] : s.products.map(x => x.id === p.id ? p : x), moves: edit === 'new' && p.stock > 0 ? [{ id: crypto.randomUUID(), at: new Date().toISOString(), pid: p.id, type: 'entrada', qty: p.stock, note: 'Stock inicial' }, ...s.moves] : s.moves })); setEdit(null); say(edit === 'new' ? 'Producto agregado' : 'Producto actualizado'); }} />}
    {del && <Modal title="Eliminar producto" onClose={() => setDel(null)}><p>¿Eliminar <b>{del.name}</b>? Se conservará su historial de movimientos.</p><div className="sp-actions"><button className="sp-btn ghost" onClick={() => setDel(null)}>Cancelar</button><button className="sp-btn danger" onClick={() => { setSt(s => ({ ...s, products: s.products.filter(p => p.id !== del.id) })); setDel(null); say('Producto eliminado'); }}>Eliminar</button></div></Modal>}
  </div>;
}

function ProductForm({ initial, all, onClose, onSave }: { initial: Prod | null; all: Prod[]; onClose: () => void; onSave: (p: Prod) => void }) {
  const [f, setF] = useState({ sku: initial?.sku ?? '', name: initial?.name ?? '', cat: initial?.cat ?? CATS[0], cost: String(initial?.cost ?? ''), price: String(initial?.price ?? ''), stock: String(initial?.stock ?? '0'), min: String(initial?.min ?? '5'), supplier: initial?.supplier ?? SUPPLIERS[0], exp: initial?.exp ?? '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (k: string, v: string) => setF(s => ({ ...s, [k]: v }));
  function submit(e: React.FormEvent) {
    e.preventDefault(); const er: Record<string, string> = {};
    if (f.name.trim().length < 3) er.name = 'Escribe el nombre del producto.';
    if (!/^[A-Za-z]{2,4}-\d{2,4}$/.test(f.sku.trim())) er.sku = 'Formato: ABC-001';
    else if (all.some(p => p.sku.toLowerCase() === f.sku.trim().toLowerCase() && p.id !== initial?.id)) er.sku = 'Ese SKU ya existe.';
    if (!(Number(f.cost) > 0)) er.cost = 'Costo mayor a 0.';
    if (!(Number(f.price) > 0)) er.price = 'Precio mayor a 0.'; else if (Number(f.price) < Number(f.cost)) er.price = 'El precio es menor al costo.';
    if (!/^\d+$/.test(f.stock)) er.stock = 'Número entero ≥ 0.';
    if (!/^\d+$/.test(f.min)) er.min = 'Número entero ≥ 0.';
    setErr(er); if (Object.keys(er).length) return;
    onSave({ id: initial?.id ?? crypto.randomUUID(), sku: f.sku.trim().toUpperCase(), name: f.name.trim(), cat: f.cat, cost: Number(f.cost), price: Number(f.price), stock: Number(f.stock), min: Number(f.min), supplier: f.supplier, exp: f.exp || undefined });
  }
  const F = (k: string, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label key={k}>{label}<input type="text" value={(f as any)[k]} onChange={e => set(k, e.target.value)} aria-invalid={!!err[k]} {...extra} />{err[k] && <em role="alert">{err[k]}</em>}</label>;
  return <Modal title={initial ? 'Editar producto' : 'Agregar producto'} onClose={onClose}>
    <form className="sp-form" onSubmit={submit} noValidate>
      {F('name', 'Producto')}{F('sku', 'SKU', { placeholder: 'ABC-001' })}
      <label>Categoría<select value={f.cat} onChange={e => set('cat', e.target.value)}>{CATS.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Proveedor<select value={f.supplier} onChange={e => set('supplier', e.target.value)}>{SUPPLIERS.map(c => <option key={c}>{c}</option>)}</select></label>
      {F('cost', 'Costo (Bs)', { inputMode: 'decimal' })}{F('price', 'Precio (Bs)', { inputMode: 'decimal' })}
      {F('stock', 'Existencias', { inputMode: 'numeric' })}{F('min', 'Mínimo', { inputMode: 'numeric' })}
      {F('exp', 'Vence (opcional)', { type: 'date' })}
      <div className="sp-actions full"><button type="button" className="sp-btn ghost" onClick={onClose}>Cancelar</button><button className="sp-btn">Guardar producto</button></div>
    </form>
  </Modal>;
}

/* ---------- Movimientos ---------- */
function Movimientos({ st, byId, apply, say }: { st: Store; byId: Record<string, Prod>; apply: (pid: string, t: MoveType, q: number, n: string) => void; say: (m: string) => void }) {
  const [pid, setPid] = useState(st.products[0]?.id ?? '');
  const [type, setType] = useState<'entrada' | 'salida' | 'ajuste'>('entrada');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState('todos');
  const p = byId[pid];
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(qty);
    if (!p) return setErr('Elige un producto.');
    if (!Number.isInteger(n) || n === 0 || (type !== 'ajuste' && n < 0)) return setErr(type === 'ajuste' ? 'Ingresa un entero distinto de 0 (negativo para descontar).' : 'Ingresa una cantidad entera mayor a 0.');
    if ((type === 'salida' && n > p.stock) || (type === 'ajuste' && p.stock + n < 0)) return setErr(`No hay suficientes unidades. Stock actual: ${p.stock}.`);
    apply(pid, type, n, note.trim() || (type === 'entrada' ? `Compra a ${p.supplier}` : type === 'salida' ? 'Salida manual' : 'Ajuste de inventario'));
    setErr(''); setQty(''); setNote(''); say('Movimiento registrado');
  }
  const list = st.moves.filter(m => filter === 'todos' || m.type === filter);
  return <div className="sp-mov">
    <form className="sp-card sp-form one" onSubmit={submit} noValidate aria-label="Registrar movimiento">
      <h2>Registrar movimiento</h2>
      <label>Producto<select value={pid} onChange={e => setPid(e.target.value)}>{st.products.map(x => <option key={x.id} value={x.id}>{x.name} ({x.stock})</option>)}</select></label>
      <div className="sp-seg" role="radiogroup" aria-label="Tipo">{(['entrada', 'salida', 'ajuste'] as const).map(t => <button type="button" key={t} role="radio" aria-checked={type === t} onClick={() => { setType(t); setErr(''); }}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
      <label>Cantidad<input value={qty} onChange={e => setQty(e.target.value)} inputMode="numeric" placeholder={type === 'ajuste' ? 'Ej. -2 o 5' : 'Ej. 12'} /></label>
      <label>Nota (opcional)<input value={note} onChange={e => setNote(e.target.value)} placeholder="Proveedor, motivo, factura…" /></label>
      {p && <p className="sp-hint">Stock actual: <b>{p.stock}</b> · Tras el movimiento: <b>{Math.max(0, p.stock + (type === 'salida' ? -Number(qty || 0) : Number(qty || 0)))}</b></p>}
      {err && <p className="sp-err" role="alert">{err}</p>}
      <button className="sp-btn">Registrar movimiento</button>
    </form>
    <section className="sp-card"><div className="sp-tools"><h2>Historial</h2><div className="sp-chips" role="group" aria-label="Filtrar">{['todos', 'entrada', 'salida', 'venta', 'ajuste'].map(t => <button key={t} aria-pressed={filter === t} onClick={() => setFilter(t)}>{t}</button>)}</div></div>
      <ul className="sp-feed full">{list.map(m => <li key={m.id}><time>{hhmm(m.at)}</time><span className={`sp-pill t-${m.type}`}>{m.type}</span><b>{byId[m.pid]?.name ?? 'Producto eliminado'}</b><em className={m.qty < 0 ? 'neg' : 'pos'}>{m.qty > 0 ? '+' : ''}{m.qty}</em><small>{m.note}</small></li>)}</ul>
      {list.length === 0 && <p className="sp-empty">Sin movimientos.</p>}</section>
  </div>;
}

/* ---------- Reportes ---------- */
function Reportes({ st, byId, salesToday }: { st: Store; byId: Record<string, Prod>; salesToday: number }) {
  const units: Record<string, number> = {};
  st.products.forEach(p => { units[p.id] = (hash(p.id) % 40) + 10; });
  st.sales.forEach(s => s.lines.forEach(l => { units[l.pid] = (units[l.pid] ?? 0) + l.qty; }));
  const top = Object.entries(units).filter(([id]) => byId[id]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxU = top[0]?.[1] ?? 1;
  const byPay = { efectivo: 0, qr: 0, tarjeta: 0 } as Record<string, number>;
  st.sales.forEach(s => { byPay[s.pay] += s.total; });
  byPay.efectivo += 3120; byPay.qr += 2480; byPay.tarjeta += 760; // semana (datos de ejemplo)
  const payTotal = Object.values(byPay).reduce((a, b) => a + b, 0);
  const week = HISTORY.reduce((a, b) => a + b, 0) + salesToday;
  const catVal = CATS.map(c => ({ c, v: st.products.filter(p => p.cat === c).reduce((a, p) => a + p.stock * p.cost, 0) }));
  const maxV = Math.max(...catVal.map(x => x.v), 1);
  const margin = st.products.reduce((a, p) => a + (p.price - p.cost) * p.stock, 0);
  return <div className="sp-grid">
    <section className="sp-kpis"><div className="sp-kpi"><small>Ventas de la semana</small><b>{bs(Math.round(week))}</b><span>7 días</span></div><div className="sp-kpi"><small>Utilidad potencial</small><b>{bs(Math.round(margin))}</b><span>si se vende todo el stock</span></div><div className="sp-kpi"><small>Productos</small><b>{st.products.length}</b><span>en catálogo</span></div></section>
    <section className="sp-card span2"><h2>Productos más vendidos</h2><ol className="sp-rank">{top.map(([id, u], i) => <li key={id}><span>{i + 1}</span><b>{byId[id].name}</b><i style={{ ['--w' as string]: `${(u / maxU) * 100}%` }} /><em>{u} u.</em></li>)}</ol></section>
    <section className="sp-card"><h2>Ventas por método de pago</h2><ul className="sp-pay">{Object.entries(byPay).map(([k, v]) => <li key={k}><span>{k === 'qr' ? 'QR' : k[0].toUpperCase() + k.slice(1)}</span><i style={{ ['--w' as string]: `${(v / payTotal) * 100}%` }} /><b>{Math.round((v / payTotal) * 100)} %</b></li>)}</ul></section>
    <section className="sp-card span3"><h2>Valor del inventario por categoría (a costo)</h2><ul className="sp-pay wide">{catVal.map(x => <li key={x.c}><span>{x.c}</span><i style={{ ['--w' as string]: `${(x.v / maxV) * 100}%` }} /><b>{bs(Math.round(x.v))}</b></li>)}</ul></section>
  </div>;
}

/* ---------- Modal ---------- */
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); ref.current?.querySelector<HTMLElement>('input,select,button')?.focus(); return () => removeEventListener('keydown', k); }, [onClose]);
  return <div className="sp-overlay" onClick={onClose}><div ref={ref} className="sp-modal" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}><header><h2>{title}</h2><button aria-label="Cerrar" onClick={onClose}>✕</button></header>{children}</div></div>;
}
