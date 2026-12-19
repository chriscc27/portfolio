import { useEffect, useId, useState } from 'react';
import { copy, type Locale } from '../data/content';

const times = ['10:00', '11:30', '15:00', '16:30'];
function localISO(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function capacity(date: string, index: number) {
  const seed = Number(date.slice(-2)) || 1;
  return [seed % 2 ? 4 : 2, 0, seed % 3 ? 6 : 2, 6][index];
}
type Booking = { date: string; guests: number; time: string };

export default function ReservationExplorer({ lang, coffee, compact = false, thumbnails }: { lang: Locale; coffee: string; compact?: boolean; thumbnails?: string }) {
  const t = copy[lang].reservation;
  const id = useId();
  const [view, setView] = useState<'experience' | 'logic'>('experience');
  const [date, setDate] = useState('');
  const [today, setToday] = useState('');
  const [limit, setLimit] = useState('');
  const [guests, setGuests] = useState(2);
  const [time, setTime] = useState(times[0]);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const now = new Date();
    const end = new Date(now); end.setDate(end.getDate() + 30);
    const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
    setToday(localISO(now)); setLimit(localISO(end)); setDate(localISO(tomorrow));
  }, []);
  function changeSelection(nextDate: string, nextGuests: number) {
    setDate(nextDate); setGuests(nextGuests); setBooking(null); setError('');
    if (capacity(nextDate, times.indexOf(time)) < nextGuests) setTime(times.find((_, i) => capacity(nextDate, i) >= nextGuests) ?? '');
  }
  function confirm(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = new Date(`${date}T12:00:00`);
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.valueOf()) || localISO(parsed) !== date || date < today || date > limit) { setError(t.invalid); return; }
    if (!times.includes(time) || capacity(date, times.indexOf(time)) < guests) { setError(t.unavailable); return; }
    setBooking({ date, guests, time }); setError('');
  }
  const formattedDate = date ? new Intl.DateTimeFormat(lang === 'es' ? 'es-BO' : 'en-GB', { day: 'numeric', month: 'long' }).format(new Date(`${date}T12:00:00`)) : '—';
  return <div className={`reservation-explorer ${compact ? 'reservation-showcase' : ''}`}>
    <div className="explorer-toolbar" role="group" aria-label={t.label}>
      <button type="button" aria-pressed={view === 'experience'} onClick={() => setView('experience')}><span aria-hidden="true">◻</span>{t.experience}</button>
      <button type="button" aria-pressed={view === 'logic'} onClick={() => setView('logic')}><span aria-hidden="true">⌘</span>{t.logic}</button>
      <span className="toolbar-indicator" aria-hidden="true"/>
    </div>
    <div className={`reservation-panel view-${view}`}>
      <div className="cafe-chrome"><b>La Cima<span>CAFÉ</span></b><span>{t.subtitle}</span><span aria-hidden="true">✳</span></div>
      <div className="cafe-scene" hidden={view !== 'experience'} style={compact ? { backgroundImage: `url(${coffee})` } : undefined}>
        <img src={coffee} width="1536" height="1024" alt="" loading="lazy" />
        <div className="cafe-scene-copy"><span>LA CIMA / CAFÉ</span><p>{t.headline}</p><small>{t.caption}</small>{compact && <span className="cafe-menu-label">{lang === 'es' ? 'Café · pastelería' : 'Coffee · pastries'}</span>}</div>
      </div>
      {compact && thumbnails && <div className="cafe-gallery" hidden={view !== 'experience'}><img src={thumbnails} alt="" width="1500" height="500" loading="lazy"/><div>{(lang === 'es' ? ['Nuestra carta', 'El lugar', 'Momentos'] : ['Our menu', 'The space', 'Moments']).map(label => <span key={label}>{label}</span>)}</div></div>}
      <div className="reservation-grid">
        <form className="booking-form" onSubmit={confirm} noValidate>
          <h3>{t.book}</h3>
          <div className="booking-fields">
            <label htmlFor={`${id}-date`}>{t.date}<input id={`${id}-date`} type="date" min={today} max={limit} value={date} required disabled={!today} onChange={e => changeSelection(e.target.value, guests)} /></label>
            {compact && <label htmlFor={`${id}-slot`}>{lang === 'es' ? 'Hora' : 'Time'}<select id={`${id}-slot`} value={time} disabled={!today} onChange={e => { setTime(e.target.value); setBooking(null); setError(''); }}>{times.map((slot, i) => <option key={slot} value={slot} disabled={capacity(date, i) < guests}>{slot}{capacity(date, i) < guests ? ` — ${t.full}` : ''}</option>)}</select></label>}
            {compact ? <div className="guest-control"><span id={`${id}-guest-label`}>{t.guests}</span><div role="group" aria-labelledby={`${id}-guest-label`}><button type="button" disabled={guests <= 1} aria-label={lang === 'es' ? 'Menos personas' : 'Fewer guests'} onClick={() => changeSelection(date, guests - 1)}>−</button><output aria-live="polite">{guests}</output><button type="button" disabled={guests >= 6} aria-label={lang === 'es' ? 'Más personas' : 'More guests'} onClick={() => changeSelection(date, guests + 1)}>+</button></div></div> : <label htmlFor={`${id}-guests`}>{t.guests}<select id={`${id}-guests`} value={guests} onChange={e => changeSelection(date, Number(e.target.value))}>{[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}</select></label>}
          </div>
          <fieldset className="time-picker" hidden={compact}><legend>{t.chooseTime}</legend><div>{times.map((slot, i) => {
            const unavailable = capacity(date, i) < guests;
            return <label key={slot} className={`${time === slot ? 'time-selected' : ''} ${unavailable ? 'time-full' : ''}`}><input type="radio" name={`${id}-time`} value={slot} checked={time === slot} disabled={unavailable || !today} onChange={() => { setTime(slot); setBooking(null); setError(''); }}/><span>{slot}</span>{unavailable && <small>{t.full}</small>}</label>;
          })}</div></fieldset>
          {error && <p role="alert" className="booking-error">{error}</p>}
          {booking ? <div className="booking-success" role="status"><b><span aria-hidden="true">✓ </span>{t.success}</b><p>{t.successDescription} {booking.guests} {t.people} · {formattedDate}, {t.at} {booking.time}.</p><button type="button" onClick={() => { setBooking(null); setError(''); }}>{t.reset} ↗</button></div> : <button className="booking-submit" type="submit" disabled={!today}>{t.confirm}<span aria-hidden="true">↗</span></button>}
          <p className="booking-disclaimer">{t.demo}</p>
        </form>
        <div className="logic-inspector" hidden={view !== 'logic'}>
          <p className="inspector-intro">{t.change}</p>
          <div><span className="eyebrow">{t.step1}</span><p>{t.inputText}</p><code>{date || '—'} · {guests} {t.people} · {time}</code></div>
          <div><span className="eyebrow">{t.step2}</span><p>{t.validationText}</p><div className="availability-bars">{times.map((slot, i) => <span key={slot} className={capacity(date, i) >= guests ? 'available' : 'unavailable'}>{slot}<b>{capacity(date, i) >= guests ? '✓' : '×'}</b></span>)}</div></div>
          <div><span className="eyebrow">{t.step3}</span><p>{t.outputText}</p><strong className={booking ? 'result-confirmed' : 'result-waiting'}>{booking ? t.confirmed : t.waiting}</strong></div>
        </div>
      </div>
    </div>
    <noscript><p>{lang === 'es' ? 'Activa JavaScript para probar la simulación interactiva.' : 'Enable JavaScript to try the interactive simulation.'}</p></noscript>
  </div>;
}
