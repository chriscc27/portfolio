import { useState } from 'react';
import { copy, type Locale } from '../data/content';

export default function SystemIllustration({ lang, illustration }: { lang: Locale; illustration: string }) {
  const t = copy[lang].illustration;
  const [active, setActive] = useState(0);
  return <figure className={`system-illustration selected-layer-${active}`} aria-label={t.label}>
    <svg className="contour-map" viewBox="0 0 620 620" fill="none" aria-hidden="true">
      {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${80-i*10} ${70+i*12}C${230+i*20} ${-10+i*8},${330-i*7} ${190-i*9},${520+i*8} ${105+i*16}S${590-i*8} ${360+i*12},${470+i*12} ${420+i*8}S${205-i*8} ${490+i*8},${115-i*8} ${590+i*4}`} />)}
    </svg>
    <img className="architecture-art" src={illustration} width="1184" height="1320" alt="" fetchPriority="high" />
    <div className="layer-controls" role="group" aria-label={t.label}>
      {t.layers.map((label, i) => <button key={label} type="button" aria-label={`0${i + 1} ${label}`} aria-pressed={active === i} onClick={() => setActive(i)} className={active === i ? 'active' : ''}>
        <span className="layer-label"><b>0{i + 1}</b> / {label}</span>
        <span className="layer-explanation">{t.descriptions[i]}</span>
        <span className="layer-leader" aria-hidden="true" />
      </button>)}
    </div>
    <div className="architecture-note" aria-hidden="true"><svg viewBox="0 0 55 55" fill="none"><path d="M43 48C40 26 22 14 8 8m0 0 10 1M8 8l2 10" /></svg>{copy[lang].hero.note.split('. ').map(line => <span key={line}>{line.replace(/\.$/, '')}.</span>)}</div>
    <p className="layer-description sr-only" aria-live="polite">{t.descriptions[active]}</p>
    <figcaption className="illustration-caption">{t.concept}</figcaption>
  </figure>;
}
