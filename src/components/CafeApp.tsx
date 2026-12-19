import { useEffect, useMemo, useRef, useState } from 'react';
import { QrCode, Toast, addDays, bs, code, fmtDate, hash, iso, useCountdown, useStored, useToast, validPhone } from './lib';

type Cat = 'cafe' | 'bebidas' | 'panaderia' | 'comer';
type Item = { id: string; cat: Cat; name: string; price: number; desc: string; tag?: string };
const CATS: { id: Cat; label: string }[] = [
  { id: 'cafe', label: 'Café' }, { id: 'bebidas', label: 'Bebidas' }, { id: 'panaderia', label: 'Panadería' }, { id: 'comer', label: 'Para comer' },
];
const MENU: Item[] = [
  { id: 'espresso', cat: 'cafe', name: 'Espresso de Caranavi', price: 12, desc: 'Notas de cacao y panela. Tueste medio.', tag: 'Yungas' },
  { id: 'americano', cat: 'cafe', name: 'Americano', price: 14, desc: 'Espresso largo, suave y limpio.' },
  { id: 'cortado', cat: 'cafe', name: 'Cortado', price: 16, desc: 'Espresso con un toque de leche texturizada.' },
  { id: 'capuchino', cat: 'cafe', name: 'Capuchino', price: 20, desc: 'Leche cremosa y arte latte de la casa.' },
  { id: 'latte', cat: 'cafe', name: 'Latte', price: 22, desc: 'Más leche, más suavidad. Con leche vegetal +4 Bs.' },
  { id: 'v60', cat: 'cafe', name: 'Filtrado V60', price: 26, desc: 'Café de Coroico, preparado a mano en 3 minutos.', tag: 'De autor' },
  { id: 'mocca', cat: 'cafe', name: 'Moka de cacao', price: 24, desc: 'Espresso, chocolate de mesa y leche.' },
  { id: 'api', cat: 'bebidas', name: 'Api morado', price: 12, desc: 'Maíz morado con canela y clavo. Bien caliente.', tag: 'Tradicional' },
  { id: 'mate', cat: 'bebidas', name: 'Mate de coca con miel', price: 12, desc: 'Ideal para la altura.' },
  { id: 'choco', cat: 'bebidas', name: 'Chocolate caliente', price: 20, desc: 'Cacao boliviano al 60 %.' },
  { id: 'mocochinchi', cat: 'bebidas', name: 'Mocochinchi', price: 10, desc: 'Refresco de durazno deshidratado, canela y azúcar.', tag: 'Tradicional' },
  { id: 'limonada', cat: 'bebidas', name: 'Limonada con jengibre', price: 16, desc: 'Fría, con menta fresca.' },
  { id: 'frappe', cat: 'bebidas', name: 'Frappé de café', price: 24, desc: 'Espresso, hielo y crema.' },
  { id: 'croissant', cat: 'panaderia', name: 'Croissant de mantequilla', price: 14, desc: 'Horneado cada mañana.' },
  { id: 'pastel', cat: 'panaderia', name: 'Api con pastel', price: 18, desc: 'Pastel de queso frito con azúcar flor + api morado.', tag: 'Combo' },
  { id: 'rollo', cat: 'panaderia', name: 'Rollo de canela', price: 16, desc: 'Glaseado de naranja.' },
  { id: 'zanahoria', cat: 'panaderia', name: 'Torta de zanahoria', price: 22, desc: 'Con nueces y crema de queso. Porción.' },
  { id: 'brownie', cat: 'panaderia', name: 'Brownie con nueces', price: 18, desc: 'Intenso, con cacao de Alto Beni.' },
  { id: 'salteña-c', cat: 'comer', name: 'Salteña de carne', price: 10, desc: 'Jugosa, recién horneada. Hasta agotar stock.', tag: 'Mañanas' },
  { id: 'salteña-p', cat: 'comer', name: 'Salteña de pollo', price: 10, desc: 'Con un toque de ají amarillo.', tag: 'Mañanas' },
  { id: 'chola', cat: 'comer', name: 'Sándwich de chola', price: 30, desc: 'Cerdo al horno, escabeche y llajua en pan de batalla.', tag: 'Clásico paceño' },
  { id: 'palta', cat: 'comer', name: 'Tostada de palta', price: 26, desc: 'Pan de masa madre, palta, tomate y huevo.', tag: 'Vegetariano' },
  { id: 'quinua', cat: 'comer', name: 'Ensalada de quinua', price: 34, desc: 'Quinua real, verduras asadas y limón.', tag: 'Vegano' },
  { id: 'desayuno', cat: 'comer', name: 'Desayuno La Cima', price: 38, desc: 'Café a elección, pan, huevos revueltos y jugo.', tag: 'Combo' },
];
const byId = Object.fromEntries(MENU.map(m => [m.id, m])) as Record<string, Item>;

const ZONES: Record<string, number> = { 'Sopocachi': 8, 'San Jorge': 8, 'Centro': 10, 'Miraflores': 10, 'Obrajes': 12, 'Calacoto': 12, 'Achumani': 15, 'Cota Cota': 18, 'El Alto (Ciudad Satélite)': 25 };
const FREE_FROM = 150;
const SEATS = 32;
const AREAS = ['Interior', 'Terraza', 'Barra'];

type ResStatus = 'Pendiente' | 'Confirmada' | 'Completada' | 'Cancelada';
type Reservation = { id: string; code: string; date: string; time: string; guests: number; name: string; phone: string; area: string; notes: string; status: ResStatus };
type OrderStatus = 'Nuevo' | 'Preparando' | 'En camino' | 'Entregado' | 'Cancelado';
type Order = { id: string; code: string; lines: { id: string; qty: number }[]; subtotal: number; fee: number; total: number; mode: 'delivery' | 'recojo'; zone: string; address: string; name: string; phone: string; pay: 'qr' | 'efectivo'; status: OrderStatus; at: string };

const today = () => iso(new Date());
const seed = (): { res: Reservation[]; orders: Order[] } => ({
  res: [
    { id: 's1', code: 'LC-7K2QA', date: today(), time: '18:30', guests: 4, name: 'Mariana Quispe', phone: '71234567', area: 'Terraza', notes: 'Cumpleaños, ¿pueden poner una vela?', status: 'Confirmada' },
    { id: 's2', code: 'LC-9ZP31', date: today(), time: '19:00', guests: 2, name: 'Diego Mamani', phone: '60987654', area: 'Interior', notes: '', status: 'Pendiente' },
    { id: 's3', code: 'LC-2M8HD', date: iso(addDays(new Date(), 1)), time: '10:00', guests: 6, name: 'Equipo Andes Tech', phone: '78886543', area: 'Interior', notes: 'Reunión de trabajo', status: 'Pendiente' },
  ],
  orders: [
    { id: 'o1', code: 'PC-4T9WE', lines: [{ id: 'capuchino', qty: 2 }, { id: 'croissant', qty: 2 }], subtotal: 68, fee: 8, total: 76, mode: 'delivery', zone: 'Sopocachi', address: 'Calle Rosendo Gutiérrez, edif. Los Pinos, 3B', name: 'Rodrigo Flores', phone: '72211998', pay: 'qr', status: 'Preparando', at: '09:12' },
    { id: 'o2', code: 'PC-1B5NX', lines: [{ id: 'chola', qty: 1 }, { id: 'mocochinchi', qty: 1 }], subtotal: 40, fee: 0, total: 40, mode: 'recojo', zone: '', address: '', name: 'Carla Vargas', phone: '65432109', pay: 'efectivo', status: 'Nuevo', at: '09:40' },
  ],
});

function slotsFor(date: string): string[] {
  const d = new Date(date + 'T00:00:00');
  const [from, to] = d.getDay() === 0 ? [9, 14] : [8, 20];
  const out: string[] = [];
  for (let h = from; h < to; h++) { out.push(`${String(h).padStart(2, '0')}:00`); out.push(`${String(h).padStart(2, '0')}:30`); }
  return out;
}

function isOpenNow() {
  const n = new Date(), h = n.getHours() + n.getMinutes() / 60;
  return n.getDay() === 0 ? h >= 9 && h < 14 : h >= 8 && h < 20;
}

export default function CafeApp({ hero, gallery }: { hero: string; gallery: string }) {
  const [store, setStore, resetStore] = useStored('cima-v2', seed());
  const [cart, setCart] = useState<Record<string, number>>({});
  const [view, setView] = useState<'site' | 'panel'>('site');
  const [cat, setCat] = useState<Cat>('cafe');
  const [drawer, setDrawer] = useState(false);
  const [toast, say] = useToast();
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const subtotal = Object.entries(cart).reduce((a, [id, q]) => a + byId[id].price * q, 0);

  const add = (id: string, d = 1) => setCart(c => { const q = (c[id] ?? 0) + d; const n = { ...c }; if (q <= 0) delete n[id]; else n[id] = q; return n; });
  const taken = (date: string, time: string) => (hash(date + time) % 25) + store.res.filter(r => r.date === date && r.time === time && r.status !== 'Cancelada').reduce((a, r) => a + r.guests, 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { document.body.style.overflow = drawer ? 'hidden' : ''; }, [drawer]);

  if (view === 'panel') return <div className="cima"><Panel store={store} setStore={setStore} onExit={() => setView('site')} onReset={() => { resetStore(); say('Datos de ejemplo restablecidos'); }} /><Toast msg={toast} /></div>;

  return (
    <div className="cima">
      <header className="cm-head">
        <a className="cm-logo" href="#inicio">La Cima<small>café de altura</small></a>
        <nav aria-label="Secciones">
          <a href="#carta">Carta</a><a href="#reservas">Reservas</a><a href="#lugar">Visítanos</a>
        </nav>
        <button type="button" className="cm-cart" onClick={() => setDrawer(true)} aria-label={`Abrir pedido, ${cartCount} productos`}>
          Pedido <span>{cartCount}</span>
        </button>
      </header>

      <section id="inicio" className="cm-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(20,12,7,.92) 20%, rgba(20,12,7,.25)), url(${hero})` }}>
        <div className="cm-hero-in">
          <p className={`cm-open ${isOpenNow() ? 'on' : ''}`}><i />{isOpenNow() ? 'Abierto ahora' : 'Cerrado ahora'} · Sopocachi, La Paz</p>
          <h1>Café de altura,<br /><em>a media cuadra de la plaza.</em></h1>
          <p>Granos de Caranavi y Coroico, tostados en La Paz. Pasa por una taza, reserva tu mesa o pide a casa.</p>
          <div className="cm-cta"><a className="cm-btn" href="#reservas">Reservar mesa</a><a className="cm-btn ghost" href="#carta">Ver la carta</a></div>
        </div>
        <ul className="cm-facts"><li><b>1.640</b> tazas al mes</li><li><b>3.640</b> msnm</li><li><b>QR</b> y efectivo</li></ul>
      </section>

      <section id="carta" className="cm-sec">
        <div className="cm-sec-head"><p className="cm-eye">La carta</p><h2>Lo que sale de la barra y del horno</h2></div>
        <div className="cm-tabs" role="tablist" aria-label="Categorías de la carta">
          {CATS.map(c => <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}
        </div>
        <div role="tabpanel"><ul className="cm-menu">
          {MENU.filter(m => m.cat === cat).map(m => (
            <li key={m.id}>
              <div className="cm-item-main">
                <h3>{m.name}{m.tag && <span className="cm-tag">{m.tag}</span>}</h3>
                <p>{m.desc}</p>
              </div>
              <span className="cm-dots" aria-hidden="true" />
              <b className="cm-price">{bs(m.price)}</b>
              {cart[m.id] ? (
                <div className="cm-step"><button aria-label={`Quitar un ${m.name}`} onClick={() => add(m.id, -1)}>−</button><output>{cart[m.id]}</output><button aria-label={`Agregar un ${m.name}`} onClick={() => add(m.id)}>+</button></div>
              ) : <button className="cm-add" aria-label={`Agregar ${m.name} al pedido`} onClick={() => { add(m.id); say(`${m.name} agregado`); }}>Agregar</button>}
            </li>
          ))}
        </ul></div>
        <p className="cm-note">Precios en bolivianos. Leche vegetal +4 Bs. Pide a casa con QR o efectivo.</p>
      </section>

      <section className="cm-gallery" aria-label="Fotos del local">
        <div style={{ backgroundImage: `url(${gallery})`, backgroundPosition: '0% 50%' }} role="img" aria-label="Panadería recién horneada" />
        <div style={{ backgroundImage: `url(${gallery})`, backgroundPosition: '50% 50%' }} role="img" aria-label="Interior del café" />
        <div style={{ backgroundImage: `url(${gallery})`, backgroundPosition: '100% 50%' }} role="img" aria-label="Plantas en la terraza" />
      </section>

      <Booking store={store} setStore={setStore} taken={taken} say={say} />

      <section id="lugar" className="cm-sec cm-visit">
        <div><p className="cm-eye">Visítanos</p><h2>Sopocachi, La Paz</h2>
          <p>A media cuadra de la Plaza Avaroa. Sube un par de escalones y huele el café.</p>
          <dl><dt>Lunes a sábado</dt><dd>08:00 – 20:00</dd><dt>Domingo</dt><dd>09:00 – 14:00</dd><dt>Delivery</dt><dd>Sopocachi, Zona Sur, Centro y El Alto · gratis desde {bs(FREE_FROM)}</dd></dl>
        </div>
        <div className="cm-map" role="img" aria-label="Ilustración del mapa del barrio"><svg viewBox="0 0 300 220" aria-hidden="true"><path d="M0 150 C60 120 90 170 160 130 S260 90 300 110" /><path d="M40 0 L90 220" /><path d="M170 0 L130 220" /><path d="M0 60 L300 40" /><circle cx="150" cy="95" r="9" /><circle cx="150" cy="95" r="22" /></svg><span>La Cima</span></div>
      </section>

      <footer className="cm-foot">
        <span>© La Cima · Negocio ficticio de demostración.</span>
        <button type="button" onClick={() => setView('panel')}>Acceso del local →</button>
      </footer>

      {cartCount > 0 && !drawer && <button className="cm-fab" onClick={() => setDrawer(true)}>Ver pedido · {cartCount} · {bs(subtotal)}</button>}
      {drawer && <OrderDrawer cart={cart} add={add} clear={() => setCart({})} subtotal={subtotal} onClose={() => setDrawer(false)} onPlace={o => setStore(s => ({ ...s, orders: [o, ...s.orders] }))} />}
      <Toast msg={toast} />
    </div>
  );
}

/* ---------- Reservas ---------- */
function Booking({ store, setStore, taken, say }: { store: { res: Reservation[] }; setStore: (f: (s: any) => any) => void; taken: (d: string, t: string) => number; say: (m: string) => void }) {
  const min = today(), max = iso(addDays(new Date(), 30));
  const [date, setDate] = useState(min);
  const [guests, setGuests] = useState(2);
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('Interior');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Reservation | null>(null);
  const slots = useMemo(() => slotsFor(date), [date]);
  const now = new Date(); const nowM = now.getHours() * 60 + now.getMinutes();
  const past = (t: string) => date === min && Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) <= nowM + 30;
  const left = (t: string) => SEATS - taken(date, t);
  const ok = (t: string) => !past(t) && left(t) >= guests;
  useEffect(() => { if (time && !ok(time)) setTime(''); }, [date, guests]); // eslint-disable-line

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!date || date < min || date > max) er.date = 'Elige una fecha entre hoy y los próximos 30 días.';
    if (!time) er.time = 'Elige un horario disponible.';
    if (name.trim().length < 3) er.name = 'Escribe tu nombre.';
    if (!validPhone(phone)) er.phone = 'Celular boliviano de 8 dígitos (empieza con 6 o 7).';
    setErrors(er);
    if (Object.keys(er).length) return;
    const r: Reservation = { id: crypto.randomUUID(), code: code('LC', date + time + name), date, time, guests, name: name.trim(), phone: phone.replace(/\D/g, ''), area, notes: notes.trim(), status: 'Pendiente' };
    setStore(s => ({ ...s, res: [r, ...s.res] }));
    setDone(r); say('Reserva enviada');
  }
  function reset() { setDone(null); setTime(''); setName(''); setPhone(''); setNotes(''); }

  const waMsg = done ? `Hola La Cima 👋 Reservé una mesa para ${done.guests} el ${fmtDate(done.date)} a las ${done.time} (${done.area}). A nombre de ${done.name}. Código ${done.code}.` : '';

  return (
    <section id="reservas" className="cm-sec cm-book">
      <div className="cm-sec-head"><p className="cm-eye">Reservas</p><h2>Tu mesa, sin esperar respuesta</h2><p>Mira los horarios en vivo y recibe la confirmación por WhatsApp.</p></div>
      {done ? (
        <div className="cm-ticket" role="status">
          <p className="cm-eye">Solicitud enviada</p>
          <h3>¡Listo, {done.name.split(' ')[0]}!</h3>
          <dl><dt>Código</dt><dd>{done.code}</dd><dt>Cuándo</dt><dd>{fmtDate(done.date)}, {done.time}</dd><dt>Personas</dt><dd>{done.guests} · {done.area}</dd><dt>Estado</dt><dd>Pendiente de confirmación</dd></dl>
          <div className="cm-wa"><small>Mensaje de WhatsApp (simulado)</small><p>{waMsg}</p></div>
          <p className="cm-note">Entra al «Acceso del local» (pie de página) para confirmar esta reserva como si fueras el café.</p>
          <button className="cm-btn" onClick={reset}>Hacer otra reserva</button>
        </div>
      ) : (
        <form className="cm-form" onSubmit={submit} noValidate>
          <div className="cm-row">
            <label>Fecha<input type="date" min={min} max={max} value={date} onChange={e => setDate(e.target.value)} aria-invalid={!!errors.date} />{errors.date && <em role="alert">{errors.date}</em>}</label>
            <label>Personas
              <div className="cm-step big"><button type="button" aria-label="Una persona menos" onClick={() => setGuests(g => Math.max(1, g - 1))}>−</button><output aria-live="polite">{guests}</output><button type="button" aria-label="Una persona más" onClick={() => setGuests(g => Math.min(10, g + 1))}>+</button></div>
            </label>
            <label>Ambiente<select value={area} onChange={e => setArea(e.target.value)}>{AREAS.map(a => <option key={a}>{a}</option>)}</select></label>
          </div>
          <fieldset><legend>Horario — {fmtDate(date)}</legend>
            {slots.length === 0 ? <p>Sin horarios este día.</p> : <div className="cm-slots" role="radiogroup" aria-label="Horarios">
              {slots.map(t => <button type="button" key={t} role="radio" aria-checked={time === t} disabled={!ok(t)} onClick={() => setTime(t)} aria-label={`${t}, ${ok(t) ? left(t) + ' lugares' : 'no disponible'}`}>{t}<small>{past(t) ? 'pasó' : left(t) < guests ? 'lleno' : `${left(t)} lug.`}</small></button>)}
            </div>}
            {errors.time && <em role="alert">{errors.time}</em>}
          </fieldset>
          <div className="cm-row">
            <label>Nombre<input value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Mariana Quispe" autoComplete="name" aria-invalid={!!errors.name} />{errors.name && <em role="alert">{errors.name}</em>}</label>
            <label>Celular (WhatsApp)<input value={phone} onChange={e => setPhone(e.target.value)} inputMode="numeric" placeholder="7XXXXXXX" autoComplete="tel-national" aria-invalid={!!errors.phone} />{errors.phone && <em role="alert">{errors.phone}</em>}</label>
          </div>
          <label>Notas (opcional)<textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Cumpleaños, coche de bebé, alergias…" /></label>
          <button className="cm-btn" type="submit">Solicitar reserva</button>
          <p className="cm-note">Simulación: no se envían datos a ningún negocio real.</p>
        </form>
      )}
    </section>
  );
}

/* ---------- Pedido ---------- */
function OrderDrawer({ cart, add, clear, subtotal, onClose, onPlace }: { cart: Record<string, number>; add: (id: string, d?: number) => void; clear: () => void; subtotal: number; onClose: () => void; onPlace: (o: Order) => void }) {
  const [step, setStep] = useState<'cart' | 'data' | 'pay' | 'done'>('cart');
  const [mode, setMode] = useState<'delivery' | 'recojo'>('delivery');
  const [zone, setZone] = useState('Sopocachi');
  const [address, setAddress] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pay, setPay] = useState<'qr' | 'efectivo'>('qr');
  const [paid, setPaid] = useState(false);
  const [change, setChange] = useState('');
  const [err, setErr] = useState<Record<string, string>>({});
  const [placed, setPlaced] = useState<Order | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);
  const fee = mode === 'delivery' ? (subtotal >= FREE_FROM ? 0 : ZONES[zone]) : 0;
  const total = subtotal + fee;
  const left = useCountdown(600, step === 'pay' && pay === 'qr');
  const lines = Object.entries(cart).map(([id, qty]) => ({ id, qty }));

  function toData() { if (lines.length) setStep('data'); }
  function toPay() {
    const e: Record<string, string> = {};
    if (name.trim().length < 3) e.name = 'Escribe tu nombre.';
    if (!validPhone(phone)) e.phone = 'Celular de 8 dígitos (6 o 7 al inicio).';
    if (mode === 'delivery' && address.trim().length < 6) e.address = 'Indica calle, número o referencia.';
    setErr(e); if (!Object.keys(e).length) setStep('pay');
  }
  function place() {
    const o: Order = { id: crypto.randomUUID(), code: code('PC', name + total + Date.now()), lines, subtotal, fee, total, mode, zone: mode === 'delivery' ? zone : '', address: address.trim(), name: name.trim(), phone: phone.replace(/\D/g, ''), pay, status: 'Nuevo', at: new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) };
    onPlace(o); setPlaced(o); clear(); setStep('done');
  }
  const waText = placed ? `Hola La Cima 👋 Pedido ${placed.code} a nombre de ${placed.name}:\n${placed.lines.map(l => `• ${l.qty}× ${byId[l.id].name}`).join('\n')}\nTotal: ${bs(placed.total)} (${placed.pay === 'qr' ? 'pagado por QR' : 'efectivo'})\n${placed.mode === 'delivery' ? `Entrega: ${placed.zone}, ${placed.address}` : 'Recojo en el local'}` : '';

  return (
    <div className="cm-overlay" onClick={onClose}>
      <aside className="cm-drawer" role="dialog" aria-modal="true" aria-label="Tu pedido" onClick={e => e.stopPropagation()}>
        <header><h2>{step === 'done' ? 'Pedido enviado' : 'Tu pedido'}</h2><button ref={closeRef} aria-label="Cerrar pedido" onClick={onClose}>✕</button></header>
        {step !== 'done' && <ol className="cm-steps" aria-label="Progreso">{['Pedido', 'Datos', 'Pago'].map((s, i) => <li key={s} aria-current={['cart', 'data', 'pay'][i] === step ? 'step' : undefined}>{s}</li>)}</ol>}

        {step === 'cart' && <div className="cm-body">
          {lines.length === 0 ? <p className="cm-empty">Tu pedido está vacío. Agrega algo de la carta.</p> : <ul className="cm-lines">{lines.map(l => <li key={l.id}><div><b>{byId[l.id].name}</b><small>{bs(byId[l.id].price)} c/u</small></div><div className="cm-step"><button aria-label={`Quitar un ${byId[l.id].name}`} onClick={() => add(l.id, -1)}>−</button><output>{l.qty}</output><button aria-label={`Agregar un ${byId[l.id].name}`} onClick={() => add(l.id)}>+</button></div><span>{bs(byId[l.id].price * l.qty)}</span></li>)}</ul>}
          <div className="cm-total"><span>Subtotal</span><b>{bs(subtotal)}</b></div>
          <p className="cm-note">Delivery gratis desde {bs(FREE_FROM)}.</p>
          <button className="cm-btn" disabled={!lines.length} onClick={toData}>Continuar</button>
        </div>}

        {step === 'data' && <div className="cm-body">
          <div className="cm-seg" role="radiogroup" aria-label="Tipo de entrega"><button role="radio" aria-checked={mode === 'delivery'} onClick={() => setMode('delivery')}>Delivery</button><button role="radio" aria-checked={mode === 'recojo'} onClick={() => setMode('recojo')}>Recojo en el local</button></div>
          <label>Nombre<input value={name} onChange={e => setName(e.target.value)} autoComplete="name" aria-invalid={!!err.name} />{err.name && <em role="alert">{err.name}</em>}</label>
          <label>Celular<input value={phone} onChange={e => setPhone(e.target.value)} inputMode="numeric" placeholder="7XXXXXXX" aria-invalid={!!err.phone} />{err.phone && <em role="alert">{err.phone}</em>}</label>
          {mode === 'delivery' && <>
            <label>Zona<select value={zone} onChange={e => setZone(e.target.value)}>{Object.entries(ZONES).map(([z, f]) => <option key={z} value={z}>{z} · {bs(f)}</option>)}</select></label>
            <label>Dirección o referencia<input value={address} onChange={e => setAddress(e.target.value)} placeholder="Calle, número, edificio, piso" aria-invalid={!!err.address} />{err.address && <em role="alert">{err.address}</em>}</label>
          </>}
          <div className="cm-total"><span>Subtotal</span><b>{bs(subtotal)}</b></div>
          <div className="cm-total"><span>Delivery</span><b>{mode === 'recojo' ? '—' : fee === 0 ? 'Gratis' : bs(fee)}</b></div>
          <div className="cm-total big"><span>Total</span><b>{bs(total)}</b></div>
          <div className="cm-actions"><button className="cm-btn ghost" onClick={() => setStep('cart')}>Atrás</button><button className="cm-btn" onClick={toPay}>Ir a pagar</button></div>
        </div>}

        {step === 'pay' && <div className="cm-body">
          <div className="cm-seg" role="radiogroup" aria-label="Método de pago"><button role="radio" aria-checked={pay === 'qr'} onClick={() => { setPay('qr'); setPaid(false); }}>QR</button><button role="radio" aria-checked={pay === 'efectivo'} onClick={() => setPay('efectivo')}>Efectivo</button></div>
          {pay === 'qr' ? <div className="cm-qr">
            <QrCode value={`lacima-${total}-${name}`} fg="#1a110b" bg="#fff7ec" />
            <p><b>{bs(total)}</b></p>
            <small>Escanea con la app de tu banco. Este QR es de demostración y no se puede escanear. Vence en {left}.</small>
            <label className="cm-check"><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} /> Ya realicé el pago (simulado)</label>
          </div> : <div className="cm-cash"><p>Pagas al recibir tu pedido.</p><label>¿Con cuánto pagas? (opcional)<input inputMode="numeric" value={change} onChange={e => setChange(e.target.value.replace(/\D/g, ''))} placeholder="Ej. 100" /></label>{change && Number(change) >= total && <p className="cm-note">Te llevamos cambio: {bs(Number(change) - total)}.</p>}{change && Number(change) < total && <em role="alert">El monto es menor al total.</em>}</div>}
          <div className="cm-total big"><span>Total</span><b>{bs(total)}</b></div>
          <div className="cm-actions"><button className="cm-btn ghost" onClick={() => setStep('data')}>Atrás</button><button className="cm-btn" disabled={(pay === 'qr' && !paid) || (pay === 'efectivo' && !!change && Number(change) < total)} onClick={place}>Confirmar pedido</button></div>
        </div>}

        {step === 'done' && placed && <div className="cm-body" role="status">
          <p className="cm-eye">Código {placed.code}</p>
          <h3>Gracias, {placed.name.split(' ')[0]} ☕</h3>
          <p>{placed.mode === 'delivery' ? `Llegará a ${placed.zone} en unos 35–45 min.` : 'Estará listo para recoger en unos 15 min.'}</p>
          <div className="cm-wa"><small>Mensaje de WhatsApp (simulado)</small><p style={{ whiteSpace: 'pre-line' }}>{waText}</p></div>
          <p className="cm-note">Míralo en el «Acceso del local» y cámbiale el estado.</p>
          <button className="cm-btn" onClick={onClose}>Volver a la carta</button>
        </div>}
      </aside>
    </div>
  );
}

/* ---------- Panel del local ---------- */
function Panel({ store, setStore, onExit, onReset }: { store: { res: Reservation[]; orders: Order[] }; setStore: (f: (s: any) => any) => void; onExit: () => void; onReset: () => void }) {
  const [tab, setTab] = useState<'res' | 'ord'>('res');
  const [day, setDay] = useState(today());
  const resDay = store.res.filter(r => r.date === day).sort((a, b) => a.time.localeCompare(b.time));
  const seats = resDay.filter(r => r.status !== 'Cancelada').reduce((a, r) => a + r.guests, 0);
  const revenue = store.orders.filter(o => o.status !== 'Cancelado').reduce((a, o) => a + o.total, 0);
  const setRes = (id: string, status: ResStatus) => setStore(s => ({ ...s, res: s.res.map((r: Reservation) => r.id === id ? { ...r, status } : r) }));
  const setOrd = (id: string, status: OrderStatus) => setStore(s => ({ ...s, orders: s.orders.map((o: Order) => o.id === id ? { ...o, status } : o) }));
  return (
    <div className="cm-panel">
      <header><div><p className="cm-eye">Acceso del local</p><h1>Panel de La Cima</h1></div><div className="cm-actions"><button className="cm-btn ghost" onClick={onReset}>Restablecer datos</button><button className="cm-btn" onClick={onExit}>← Volver al sitio</button></div></header>
      <div className="cm-kpis">
        <div><small>Reservas del día</small><b>{resDay.length}</b></div>
        <div><small>Comensales</small><b>{seats}</b></div>
        <div><small>Pedidos</small><b>{store.orders.length}</b></div>
        <div><small>Ventas por pedidos</small><b>{bs(revenue)}</b></div>
      </div>
      <div className="cm-tabs" role="tablist"><button role="tab" aria-selected={tab === 'res'} onClick={() => setTab('res')}>Reservas</button><button role="tab" aria-selected={tab === 'ord'} onClick={() => setTab('ord')}>Pedidos</button></div>
      {tab === 'res' ? <>
        <label className="cm-dayp">Día<input type="date" value={day} onChange={e => setDay(e.target.value)} /></label>
        {resDay.length === 0 ? <p className="cm-empty">Sin reservas para este día.</p> : <ul className="cm-list">{resDay.map(r => <li key={r.id}>
          <div><b>{r.time} · {r.name}</b><small>{r.guests} personas · {r.area} · {r.code} · 📱 {r.phone}</small>{r.notes && <small>“{r.notes}”</small>}</div>
          <select aria-label={`Estado de la reserva de ${r.name}`} value={r.status} data-status={r.status} onChange={e => setRes(r.id, e.target.value as ResStatus)}>{['Pendiente', 'Confirmada', 'Completada', 'Cancelada'].map(s => <option key={s}>{s}</option>)}</select>
        </li>)}</ul>}
      </> : (store.orders.length === 0 ? <p className="cm-empty">Aún no hay pedidos.</p> : <ul className="cm-list">{store.orders.map(o => <li key={o.id}>
        <div><b>{o.code} · {o.name} · {bs(o.total)}</b><small>{o.lines.map(l => `${l.qty}× ${byId[l.id].name}`).join(', ')}</small><small>{o.mode === 'delivery' ? `Delivery · ${o.zone}, ${o.address}` : 'Recojo en local'} · {o.pay === 'qr' ? 'QR pagado' : 'Efectivo'} · {o.at}</small></div>
        <select aria-label={`Estado del pedido ${o.code}`} value={o.status} data-status={o.status} onChange={e => setOrd(o.id, e.target.value as OrderStatus)}>{['Nuevo', 'Preparando', 'En camino', 'Entregado', 'Cancelado'].map(s => <option key={s}>{s}</option>)}</select>
      </li>)}</ul>)}
    </div>
  );
}
