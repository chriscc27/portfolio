import { useEffect, useMemo, useState } from 'react';
import { QrCode, Toast, bs, code, hash, useCountdown, useStored, useToast, validPhone } from './lib';

type Img = 'hoodie' | 'tee' | 'cap' | 'tote';
type Color = { name: string; hex: string; filter: string };
type Product = { id: string; name: string; cat: 'ropa' | 'accesorios'; price: number; was?: number; badge?: string; img: Img; colors: Color[]; sizes: string[]; desc: string; care: string };
const DARK = 'brightness(.42) contrast(1.15) saturate(.6)';
const OLIVE = 'sepia(1) hue-rotate(38deg) saturate(1.3) brightness(.62)';
const CLAY = 'sepia(.9) hue-rotate(-18deg) saturate(1.6) brightness(.78)';
const PRODUCTS: Product[] = [
  { id: 'hoodie', name: 'Hoodie esencial', cat: 'ropa', price: 240, badge: 'Más vendido', img: 'hoodie', sizes: ['S', 'M', 'L', 'XL'], colors: [{ name: 'Arena', hex: '#e8e0cf', filter: 'none' }, { name: 'Grafito', hex: '#3a3a3c', filter: DARK }, { name: 'Oliva', hex: '#5b6340', filter: OLIVE }],
    desc: 'Algodón perchado de 320 g, capucha doble y bolsillo canguro. Pensado para las mañanas frías de La Paz.', care: 'Lavar a mano o ciclo delicado, máx. 30 °C. No usar secadora.' },
  { id: 'tee', name: 'Camiseta clásica', cat: 'ropa', price: 95, was: 120, badge: 'Oferta', img: 'tee', sizes: ['S', 'M', 'L', 'XL'], colors: [{ name: 'Crudo', hex: '#efe9dc', filter: 'none' }, { name: 'Grafito', hex: '#3a3a3c', filter: DARK }, { name: 'Terracota', hex: '#a2553a', filter: CLAY }],
    desc: 'Algodón peinado 180 g, corte recto y cuello reforzado. Se siente bien desde el primer día.', care: 'Lavar del revés con colores similares. Planchar a baja temperatura.' },
  { id: 'cap', name: 'Gorra negra', cat: 'accesorios', price: 78, img: 'cap', sizes: ['Única'], colors: [{ name: 'Negro', hex: '#161616', filter: 'none' }],
    desc: 'Sarga de algodón, seis paneles y ajuste trasero. Visera curva.', care: 'Limpiar con paño húmedo. No sumergir.' },
  { id: 'tote', name: 'Bolsa de tela', cat: 'accesorios', price: 68, badge: 'Nuevo', img: 'tote', sizes: ['Única'], colors: [{ name: 'Natural', hex: '#e9dfc8', filter: 'none' }, { name: 'Negro', hex: '#222', filter: 'brightness(.28) contrast(1.1)' }],
    desc: 'Lona gruesa con asas reforzadas. Para el mercado, la universidad o el trabajo.', care: 'Lavar a mano. Secar a la sombra.' },
];
const pById = Object.fromEntries(PRODUCTS.map(p => [p.id, p])) as Record<string, Product>;
const stockOf = (p: Product, color: string, size: string) => { const n = hash(p.id + color + size) % 8; return n < 2 ? 0 : n - 1; };

const CITIES: Record<string, { fee: number; eta: string }> = {
  'La Paz': { fee: 15, eta: 'Hoy o mañana, en moto' }, 'El Alto': { fee: 18, eta: 'Mañana, en moto' },
  'Cochabamba': { fee: 30, eta: '24–48 h, flota + oficina' }, 'Santa Cruz': { fee: 35, eta: '48–72 h, flota + oficina' }, 'Sucre': { fee: 32, eta: '48 h, flota + oficina' },
  'Oruro': { fee: 25, eta: '24 h, flota + oficina' }, 'Potosí': { fee: 32, eta: '48 h, flota + oficina' }, 'Tarija': { fee: 38, eta: '72 h, flota + oficina' },
};
const FREE_SHIP = 300;

type Line = { key: string; id: string; color: string; size: string; qty: number };
type OrderRec = { code: string; lines: Line[]; subtotal: number; discount: number; ship: number; total: number; name: string; city: string; method: string; pay: string; wa: string };

const Photo = ({ p, color, className = '' }: { p: Product; color?: string; className?: string }) => {
  const c = p.colors.find(x => x.name === color) ?? p.colors[0];
  return <div className={`nb-photo ${className}`} data-img={p.img} style={{ filter: c.filter }} role="img" aria-label={`${p.name} en ${c.name}`} />;
};

export default function ShopApp({ hoodie, thumbs }: { hoodie: string; thumbs: string }) {
  const [cart, setCart, resetCart] = useStored<Line[]>('nebula-cart-v2', []);
  const [wish, setWish] = useStored<string[]>('nebula-wish-v2', []);
  const [view, setView] = useState<'shop' | 'product' | 'checkout' | 'done'>('shop');
  const [current, setCurrent] = useState<Product>(PRODUCTS[0]);
  const [drawer, setDrawer] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [order, setOrder] = useState<OrderRec | null>(null);
  const [toast, say] = useToast();

  const count = cart.reduce((a, l) => a + l.qty, 0);
  const subtotal = cart.reduce((a, l) => a + pById[l.id].price * l.qty, 0);
  const couponOk = coupon === 'LAPAZ10' || coupon === 'ENVIOGRATIS';
  const discount = coupon === 'LAPAZ10' ? Math.round(subtotal * 0.1) : 0;

  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  useEffect(() => { document.body.style.overflow = drawer ? 'hidden' : ''; }, [drawer]);
  useEffect(() => { scrollTo({ top: 0 }); }, [view, current]);

  function addToCart(p: Product, color: string, size: string, qty = 1) {
    const max = stockOf(p, color, size), key = `${p.id}|${color}|${size}`;
    setCart(c => { const ex = c.find(l => l.key === key); const have = ex?.qty ?? 0; const q = Math.min(max, have + qty); return ex ? c.map(l => l.key === key ? { ...l, qty: q } : l) : [...c, { key, id: p.id, color, size, qty: q }]; });
    say(`${p.name} (${color}, ${size}) agregado`); setDrawer(true);
  }
  const setQty = (key: string, d: number) => setCart(c => c.flatMap(l => { if (l.key !== key) return [l]; const p = pById[l.id]; const q = Math.min(stockOf(p, l.color, l.size), l.qty + d); return q <= 0 ? [] : [{ ...l, qty: q }]; }));
  const open = (p: Product) => { setCurrent(p); setView('product'); };
  const toggleWish = (id: string) => setWish(w => w.includes(id) ? w.filter(x => x !== id) : [...w, id]);

  return (
    <div className="nb" style={{ ['--hoodie' as string]: `url(${hoodie})`, ['--thumbs' as string]: `url(${thumbs})` }}>
      <div className="nb-announce" aria-label="Avisos"><div><span>Envíos a todo Bolivia por flota y encomienda</span><span>Paga con QR de cualquier banco</span><span>Cambios dentro de 7 días</span><span>Código LAPAZ10: 10 % en tu primera compra</span>
        <span aria-hidden="true">Envíos a todo Bolivia por flota y encomienda</span><span aria-hidden="true">Paga con QR de cualquier banco</span><span aria-hidden="true">Cambios dentro de 7 días</span><span aria-hidden="true">Código LAPAZ10: 10 % en tu primera compra</span></div></div>
      <header className="nb-head">
        <button className="nb-logo" onClick={() => setView('shop')}>nébula<sup>®</sup></button>
        <nav aria-label="Principal"><button onClick={() => { setView('shop'); setTimeout(() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' }), 50); }}>Tienda</button><button onClick={() => setView('shop')}>Inicio</button></nav>
        <div className="nb-tools">
          <span className="nb-heart-count" title="Favoritos" aria-label={`${wish.length} favoritos`}>♡ {wish.length}</span>
          <button className="nb-bag" onClick={() => setDrawer(true)} aria-label={`Abrir carrito, ${count} productos`}>Carrito <b>{count}</b></button>
        </div>
      </header>

      {view === 'shop' && <Shop open={open} wish={wish} toggleWish={toggleWish} />}
      {view === 'product' && <ProductPage p={current} onBack={() => setView('shop')} onAdd={addToCart} wish={wish.includes(current.id)} toggleWish={() => toggleWish(current.id)} open={open} />}
      {view === 'checkout' && <Checkout cart={cart} subtotal={subtotal} discount={discount} freeShip={coupon === 'ENVIOGRATIS' || subtotal - discount >= FREE_SHIP} onBack={() => setView('shop')} onDone={o => { setOrder(o); resetCart(); setCoupon(''); setView('done'); }} />}
      {view === 'done' && order && <Done order={order} onShop={() => setView('shop')} />}

      <footer className="nb-foot">
        <div><b>nébula®</b><p>Tienda ficticia de demostración. Ropa esencial pensada para Bolivia.</p></div>
        <div><b>Ayuda</b><p>Envíos · Cambios · Tallas</p></div>
        <div><b>Pagos</b><p>QR · Transferencia · Contra entrega (La Paz y El Alto)</p></div>
      </footer>

      {drawer && <div className="nb-overlay" onClick={() => setDrawer(false)}>
        <aside className="nb-drawer" role="dialog" aria-modal="true" aria-label="Carrito" onClick={e => e.stopPropagation()}>
          <header><h2>Tu carrito <span>({count})</span></h2><button aria-label="Cerrar carrito" onClick={() => setDrawer(false)}>✕</button></header>
          {cart.length === 0 ? <div className="nb-empty"><p>Tu carrito está vacío.</p><button className="nb-btn" onClick={() => setDrawer(false)}>Seguir comprando</button></div> : <>
            <div className="nb-ship-bar"><p>{subtotal >= FREE_SHIP ? '¡Tienes envío gratis a La Paz y El Alto!' : `Te faltan ${bs(FREE_SHIP - subtotal)} para envío gratis en La Paz y El Alto`}</p><i style={{ ['--w' as string]: `${Math.min(100, (subtotal / FREE_SHIP) * 100)}%` }} /></div>
            <ul className="nb-lines">{cart.map(l => { const p = pById[l.id]; return <li key={l.key}><Photo p={p} color={l.color} className="sm" /><div><b>{p.name}</b><small>{l.color} · {l.size}</small><div className="nb-qty"><button aria-label={`Quitar un ${p.name}`} onClick={() => setQty(l.key, -1)}>−</button><output>{l.qty}</output><button aria-label={`Agregar un ${p.name}`} onClick={() => setQty(l.key, 1)} disabled={l.qty >= stockOf(p, l.color, l.size)}>+</button></div></div><span>{bs(p.price * l.qty)}</span></li>; })}</ul>
            <form className="nb-coupon" onSubmit={e => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('c') ?? '').trim().toUpperCase(); if (v === 'LAPAZ10' || v === 'ENVIOGRATIS') { setCoupon(v); say('Cupón aplicado'); } else { setCoupon(''); say('Cupón no válido'); } }}>
              <input name="c" placeholder="Cupón (prueba LAPAZ10)" aria-label="Código de cupón" /><button>Aplicar</button></form>
            {couponOk && <p className="nb-ok">Cupón {coupon} aplicado{discount ? `: −${bs(discount)}` : ': envío gratis'}</p>}
            <dl className="nb-sum"><dt>Subtotal</dt><dd>{bs(subtotal)}</dd>{discount > 0 && <><dt>Descuento</dt><dd>−{bs(discount)}</dd></>}<dt>Envío</dt><dd>Se calcula al pagar</dd></dl>
            <button className="nb-btn full" onClick={() => { setDrawer(false); setView('checkout'); }}>Ir a pagar · {bs(subtotal - discount)}</button>
          </>}
        </aside></div>}
      <Toast msg={toast} />
    </div>
  );
}

/* ---------------- Tienda ---------------- */
function Shop({ open, wish, toggleWish }: { open: (p: Product) => void; wish: string[]; toggleWish: (id: string) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'todo' | 'ropa' | 'accesorios'>('todo');
  const [max, setMax] = useState(250);
  const [size, setSize] = useState('');
  const [sort, setSort] = useState('destacados');
  const [onlyWish, setOnlyWish] = useState(false);
  const list = useMemo(() => PRODUCTS.filter(p => (cat === 'todo' || p.cat === cat) && p.price <= max && (!size || p.sizes.includes(size)) && (!onlyWish || wish.includes(p.id)) && p.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => sort === 'menor' ? a.price - b.price : sort === 'mayor' ? b.price - a.price : 0), [q, cat, max, size, sort, onlyWish, wish]);
  return <>
    <section className="nb-hero">
      <div className="nb-hero-copy"><p className="nb-eye">Colección 01 · Hecha para La Paz</p><h1>Lo<br />esencial,<br /><em>bien hecho.</em></h1><p>Prendas simples para el día a día, del frío del altiplano al sol del valle.</p><a className="nb-btn" href="#catalogo">Ver colección ↓</a></div>
      <div className="nb-hero-img" role="img" aria-label="Hoodie color arena colgado en una pared" />
      <div className="nb-aguayo" aria-hidden="true" />
    </section>
    <section id="catalogo" className="nb-cat">
      <div className="nb-cat-head"><h2>Colección <span>({list.length})</span></h2>
        <div className="nb-filters">
          <label>Buscar<input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Hoodie, gorra…" /></label>
          <label>Ordenar<select value={sort} onChange={e => setSort(e.target.value)}><option value="destacados">Destacados</option><option value="menor">Menor precio</option><option value="mayor">Mayor precio</option></select></label>
          <label>Hasta {bs(max)}<input type="range" min={60} max={250} step={10} value={max} onChange={e => setMax(Number(e.target.value))} /></label>
        </div></div>
      <div className="nb-chips" role="group" aria-label="Filtros rápidos">
        {(['todo', 'ropa', 'accesorios'] as const).map(c => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c === 'todo' ? 'Todo' : c === 'ropa' ? 'Ropa' : 'Accesorios'}</button>)}
        <span aria-hidden="true">|</span>
        {['S', 'M', 'L', 'XL'].map(s => <button key={s} aria-pressed={size === s} onClick={() => setSize(size === s ? '' : s)} aria-label={`Talla ${s}`}>{s}</button>)}
        <span aria-hidden="true">|</span>
        <button aria-pressed={onlyWish} onClick={() => setOnlyWish(!onlyWish)}>♡ Favoritos</button>
      </div>
      {list.length === 0 ? <p className="nb-none">No encontramos productos con esos filtros. <button onClick={() => { setQ(''); setCat('todo'); setMax(250); setSize(''); setOnlyWish(false); }}>Limpiar filtros</button></p> :
        <ul className="nb-grid">{list.map(p => <li key={p.id} className="nb-card">
          <button className="nb-card-img" onClick={() => open(p)} aria-label={`Ver ${p.name}`}><Photo p={p} />{p.badge && <span className="nb-badge">{p.badge}</span>}</button>
          <button className="nb-fav" aria-pressed={wish.includes(p.id)} aria-label={`${wish.includes(p.id) ? 'Quitar de' : 'Agregar a'} favoritos: ${p.name}`} onClick={() => toggleWish(p.id)}>{wish.includes(p.id) ? '♥' : '♡'}</button>
          <div className="nb-card-info"><div><h3>{p.name}</h3><p className="nb-sw">{p.colors.map(c => <i key={c.name} style={{ background: c.hex }} title={c.name} />)}</p></div><p className="nb-price">{p.was && <s>{bs(p.was)}</s>} {bs(p.price)}</p></div>
        </li>)}</ul>}
    </section>
    <section className="nb-promos"><div><b>QR</b><p>Paga desde la app de tu banco</p></div><div><b>24–72 h</b><p>Envíos a las 8 ciudades principales</p></div><div><b>7 días</b><p>Cambios sin vueltas</p></div></section>
  </>;
}

/* ---------------- Producto ---------------- */
function ProductPage({ p, onBack, onAdd, wish, toggleWish, open }: { p: Product; onBack: () => void; onAdd: (p: Product, c: string, s: string, q: number) => void; wish: boolean; toggleWish: () => void; open: (p: Product) => void }) {
  const [color, setColor] = useState(p.colors[0].name);
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  useEffect(() => { setColor(p.colors[0].name); setSize(p.sizes.length === 1 ? p.sizes[0] : ''); setQty(1); setErr(''); }, [p]);
  const left = size ? stockOf(p, color, size) : null;
  useEffect(() => { if (left !== null && qty > Math.max(1, left)) setQty(Math.max(1, left)); }, [left]); // eslint-disable-line
  function add() { if (!size) return setErr('Elige una talla.'); if (!left) return setErr('Esa combinación está agotada.'); setErr(''); onAdd(p, color, size, qty); }
  return <div className="nb-prod">
    <button className="nb-back" onClick={onBack}>← Volver a la colección</button>
    <div className="nb-prod-grid">
      <div className="nb-prod-img"><Photo p={p} color={color} />{p.badge && <span className="nb-badge">{p.badge}</span>}</div>
      <div className="nb-prod-info">
        <p className="nb-eye">{p.cat === 'ropa' ? 'Ropa' : 'Accesorios'} · Nébula</p>
        <h1>{p.name}</h1>
        <p className="nb-price lg">{p.was && <s>{bs(p.was)}</s>} {bs(p.price)}</p>
        <p>{p.desc}</p>
        <fieldset><legend>Color: <b>{color}</b></legend><div className="nb-sw lg">{p.colors.map(c => <button key={c.name} aria-pressed={color === c.name} aria-label={c.name} style={{ background: c.hex }} onClick={() => setColor(c.name)} />)}</div></fieldset>
        <fieldset><legend>Talla {p.cat === 'ropa' && <a href="#guia" onClick={e => { e.preventDefault(); document.getElementById('guia')?.setAttribute('open', ''); document.getElementById('guia')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>Guía de tallas</a>}</legend>
          <div className="nb-sizes">{p.sizes.map(s => { const n = stockOf(p, color, s); return <button key={s} aria-pressed={size === s} disabled={n === 0} onClick={() => { setSize(s); setErr(''); }}>{s}{n === 0 && <small>Agotado</small>}</button>; })}</div>
        </fieldset>
        {left !== null && left > 0 && left <= 3 && <p className="nb-low">¡Solo quedan {left}!</p>}
        <div className="nb-buy"><div className="nb-qty big"><button aria-label="Menos" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button><output>{qty}</output><button aria-label="Más" onClick={() => setQty(q => Math.min(Math.max(1, left ?? 5), q + 1))}>+</button></div>
          <button className="nb-btn" onClick={add}>Agregar al carrito</button>
          <button className="nb-fav inline" aria-pressed={wish} aria-label="Favorito" onClick={toggleWish}>{wish ? '♥' : '♡'}</button></div>
        {err && <p role="alert" className="nb-err">{err}</p>}
        <details open><summary>Descripción y cuidados</summary><p>{p.care}</p></details>
        <details id="guia"><summary>Guía de tallas</summary><table><thead><tr><th>Talla</th><th>Pecho (cm)</th><th>Largo (cm)</th></tr></thead><tbody><tr><td>S</td><td>96</td><td>68</td></tr><tr><td>M</td><td>102</td><td>71</td></tr><tr><td>L</td><td>108</td><td>74</td></tr><tr><td>XL</td><td>114</td><td>77</td></tr></tbody></table></details>
        <details><summary>Envíos y cambios</summary><p>La Paz y El Alto: 15–18 Bs en moto. Otras ciudades: 25–38 Bs por flota, recoges en la oficina de transporte. Cambios dentro de 7 días con la etiqueta puesta.</p></details>
      </div>
    </div>
    <h2 className="nb-more-t">También te puede gustar</h2>
    <ul className="nb-grid sm">{PRODUCTS.filter(x => x.id !== p.id).slice(0, 3).map(x => <li key={x.id} className="nb-card"><button className="nb-card-img" onClick={() => open(x)} aria-label={`Ver ${x.name}`}><Photo p={x} /></button><div className="nb-card-info"><h3>{x.name}</h3><p className="nb-price">{bs(x.price)}</p></div></li>)}</ul>
  </div>;
}

/* ---------------- Checkout ---------------- */
function Checkout({ cart, subtotal, discount, freeShip, onBack, onDone }: { cart: Line[]; subtotal: number; discount: number; freeShip: boolean; onBack: () => void; onDone: (o: OrderRec) => void }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ name: '', phone: '', email: '', nit: '', razon: '', city: 'La Paz', zone: '', address: '', method: 'domicilio' as 'domicilio' | 'oficina' | 'tienda', pay: 'qr' as 'qr' | 'transferencia' | 'contra', ok: false });
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (k: string, v: string | boolean) => setF(s => ({ ...s, [k]: v }));
  const local = f.city === 'La Paz' || f.city === 'El Alto';
  const method = local ? (f.method === 'oficina' ? 'domicilio' : f.method) : (f.method === 'tienda' ? 'oficina' : f.method === 'domicilio' ? 'oficina' : f.method);
  const baseFee = method === 'tienda' ? 0 : CITIES[f.city].fee;
  const ship = method === 'tienda' ? 0 : (freeShip && local ? 0 : baseFee);
  const total = subtotal - discount + ship;
  const pay = !local && f.pay === 'contra' ? 'qr' : f.pay;
  const left = useCountdown(600, step === 3 && pay === 'qr');

  function next1() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = 'Escribe tu nombre completo.';
    if (!validPhone(f.phone)) e.phone = 'Celular de 8 dígitos (empieza con 6 o 7).';
    if (f.nit && !/^\d{5,12}$/.test(f.nit)) e.nit = 'NIT o CI: solo números (5 a 12 dígitos).';
    if (f.nit && f.razon.trim().length < 2) e.razon = 'Indica la razón social para la factura.';
    setErr(e); if (!Object.keys(e).length) setStep(2);
  }
  function next2() {
    const e: Record<string, string> = {};
    if (method !== 'tienda' && f.address.trim().length < 5) e.address = method === 'oficina' ? 'Indica a nombre de quién recogerás en la oficina.' : 'Indica calle, número y referencia.';
    setErr(e); if (!Object.keys(e).length) setStep(3);
  }
  function confirm() {
    const c = code('NB', f.name + total + Date.now());
    const lines = cart;
    const wa = `Hola Nébula 👋 Pedido ${c} a nombre de ${f.name}.\n${lines.map(l => `• ${l.qty}× ${pById[l.id].name} (${l.color}, ${l.size})`).join('\n')}\nTotal: ${bs(total)} · ${pay === 'qr' ? 'Pagado con QR' : pay === 'transferencia' ? 'Transferencia (comprobante adjunto)' : 'Contra entrega'}\n${method === 'tienda' ? 'Recojo en tienda (Sopocachi)' : method === 'oficina' ? `Envío a ${f.city}, recojo en oficina de flota` : `Entrega en ${f.city}${f.zone ? ', ' + f.zone : ''}`}`;
    onDone({ code: c, lines, subtotal, discount, ship, total, name: f.name, city: f.city, method, pay, wa });
  }
  if (cart.length === 0) return <div className="nb-wrap"><p className="nb-none">Tu carrito está vacío. <button onClick={onBack}>Volver a la tienda</button></p></div>;
  return <div className="nb-wrap nb-check">
    <button className="nb-back" onClick={onBack}>← Seguir comprando</button>
    <ol className="nb-steps" aria-label="Pasos del pedido">{['Tus datos', 'Entrega', 'Pago'].map((s, i) => <li key={s} aria-current={step === i + 1 ? 'step' : undefined} data-done={step > i + 1}>{i + 1}. {s}</li>)}</ol>
    <div className="nb-check-grid">
      <div className="nb-panel">
        {step === 1 && <>
          <h2>Tus datos</h2>
          <label>Nombre completo<input value={f.name} onChange={e => set('name', e.target.value)} autoComplete="name" aria-invalid={!!err.name} />{err.name && <em role="alert">{err.name}</em>}</label>
          <label>Celular (WhatsApp)<input value={f.phone} onChange={e => set('phone', e.target.value)} inputMode="numeric" placeholder="7XXXXXXX" autoComplete="tel-national" aria-invalid={!!err.phone} />{err.phone && <em role="alert">{err.phone}</em>}</label>
          <label>Correo (opcional)<input type="email" value={f.email} onChange={e => set('email', e.target.value)} autoComplete="email" /></label>
          <details className="nb-fact"><summary>Necesito factura (NIT / CI)</summary>
            <label>NIT o CI<input value={f.nit} onChange={e => set('nit', e.target.value)} inputMode="numeric" aria-invalid={!!err.nit} />{err.nit && <em role="alert">{err.nit}</em>}</label>
            <label>Razón social<input value={f.razon} onChange={e => set('razon', e.target.value)} aria-invalid={!!err.razon} />{err.razon && <em role="alert">{err.razon}</em>}</label></details>
          <button className="nb-btn" onClick={next1}>Continuar a entrega</button>
        </>}
        {step === 2 && <>
          <h2>Entrega</h2>
          <label>Ciudad<select value={f.city} onChange={e => set('city', e.target.value)}>{Object.keys(CITIES).map(c => <option key={c}>{c}</option>)}</select></label>
          <div className="nb-opts" role="radiogroup" aria-label="Forma de entrega">
            {local ? <>
              <button role="radio" aria-checked={method === 'domicilio'} onClick={() => set('method', 'domicilio')}><b>A domicilio en moto</b><small>{CITIES[f.city].eta}</small><span>{freeShip ? 'Gratis' : bs(CITIES[f.city].fee)}</span></button>
              <button role="radio" aria-checked={method === 'tienda'} onClick={() => set('method', 'tienda')}><b>Recojo en tienda · Sopocachi</b><small>Listo en 2 horas</small><span>Gratis</span></button>
            </> : <button role="radio" aria-checked="true"><b>Envío por flota a {f.city}</b><small>{CITIES[f.city].eta}. Recoges en la oficina del transporte.</small><span>{bs(CITIES[f.city].fee)}</span></button>}
          </div>
          {method !== 'tienda' && <>
            {local && <label>Zona o barrio<input value={f.zone} onChange={e => set('zone', e.target.value)} placeholder={f.city === 'La Paz' ? 'Ej. Sopocachi, Calacoto, San Pedro' : 'Ej. Ciudad Satélite, Villa Adela'} /></label>}
            <label>{method === 'oficina' ? 'Recogerá (nombre y CI)' : 'Dirección y referencia'}<input value={f.address} onChange={e => set('address', e.target.value)} placeholder={method === 'oficina' ? 'Nombre completo y CI' : 'Calle, número, edificio, “frente a…”'} aria-invalid={!!err.address} />{err.address && <em role="alert">{err.address}</em>}</label></>}
          <div className="nb-actions"><button className="nb-btn ghost" onClick={() => setStep(1)}>Atrás</button><button className="nb-btn" onClick={next2}>Continuar a pago</button></div>
        </>}
        {step === 3 && <>
          <h2>Pago</h2>
          <div className="nb-opts" role="radiogroup" aria-label="Método de pago">
            <button role="radio" aria-checked={pay === 'qr'} onClick={() => set('pay', 'qr')}><b>QR bancario</b><small>Desde la app de cualquier banco</small></button>
            <button role="radio" aria-checked={pay === 'transferencia'} onClick={() => set('pay', 'transferencia')}><b>Transferencia</b><small>Cuenta de ejemplo</small></button>
            {local && <button role="radio" aria-checked={pay === 'contra'} onClick={() => set('pay', 'contra')}><b>Contra entrega</b><small>Pagas en efectivo al recibir</small></button>}
          </div>
          {pay === 'qr' && <div className="nb-qr"><QrCode value={`nebula-${total}-${f.name}`} fg="#111" bg="#fff" /><div><b>{bs(total)}</b><p>Escanea con tu app bancaria. QR de demostración (no escaneable). Vence en <b>{left}</b>.</p></div></div>}
          {pay === 'transferencia' && <div className="nb-bank"><p>Banco de Ejemplo · Cta. Cte. <b>000-0000000-0-00</b></p><p>Titular: Nébula S.R.L. (ficticio)</p><p>Monto: <b>{bs(total)}</b></p></div>}
          {pay === 'contra' && <p className="nb-bank">Pagarás {bs(total)} al recibir. Ten billetes pequeños para agilizar la entrega.</p>}
          {pay !== 'contra' && <label className="nb-check-l"><input type="checkbox" checked={f.ok} onChange={e => set('ok', e.target.checked)} /> {pay === 'qr' ? 'Ya realicé el pago (simulado)' : 'Adjunté mi comprobante (simulado)'}</label>}
          <div className="nb-actions"><button className="nb-btn ghost" onClick={() => setStep(2)}>Atrás</button><button className="nb-btn" disabled={pay !== 'contra' && !f.ok} onClick={confirm}>Confirmar pedido · {bs(total)}</button></div>
        </>}
      </div>
      <aside className="nb-panel nb-recap" aria-label="Resumen del pedido">
        <h2>Resumen</h2>
        <ul>{cart.map(l => <li key={l.key}><Photo p={pById[l.id]} color={l.color} className="sm" /><div><b>{pById[l.id].name}</b><small>{l.color} · {l.size} · ×{l.qty}</small></div><span>{bs(pById[l.id].price * l.qty)}</span></li>)}</ul>
        <dl className="nb-sum"><dt>Subtotal</dt><dd>{bs(subtotal)}</dd>{discount > 0 && <><dt>Descuento</dt><dd>−{bs(discount)}</dd></>}<dt>Envío</dt><dd>{step === 1 ? '—' : ship === 0 ? 'Gratis' : bs(ship)}</dd><dt className="t">Total</dt><dd className="t">{bs(total)}</dd></dl>
      </aside>
    </div>
  </div>;
}

/* ---------------- Confirmación ---------------- */
function Done({ order, onShop }: { order: OrderRec; onShop: () => void }) {
  const [stage, setStage] = useState(0);
  const labels = ['Pedido recibido', 'Preparando', order.method === 'tienda' ? 'Listo para recoger' : 'Despachado', order.method === 'tienda' ? 'Entregado' : 'Entregado'];
  return <div className="nb-wrap nb-done" role="status">
    <p className="nb-eye">Pedido {order.code}</p>
    <h1>¡Gracias, {order.name.split(' ')[0]}!</h1>
    <p>Tu pedido de {bs(order.total)} fue registrado en esta simulación. No se cobró nada.</p>
    <ol className="nb-track" aria-label="Seguimiento">{labels.map((l, i) => <li key={l} data-on={i <= stage}><span>{i + 1}</span>{l}</li>)}</ol>
    <button className="nb-btn ghost" disabled={stage >= 3} onClick={() => setStage(s => Math.min(3, s + 1))}>Avanzar estado (demo)</button>
    <div className="nb-wa"><small>Mensaje de WhatsApp (simulado)</small><p>{order.wa}</p></div>
    <button className="nb-btn" onClick={onShop}>Volver a la tienda</button>
  </div>;
}
