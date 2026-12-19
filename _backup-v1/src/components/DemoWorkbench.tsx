import { useEffect, useState } from 'react';
import type { Locale, ProjectKey } from '../data/content';
import ReservationExplorer from './ReservationExplorer';
import ShopDemo from './ShopDemo';
import InventoryDemo from './InventoryDemo';

type Props = { lang: Locale; kind: ProjectKey; coffee: string; hoodie: string; triptych: string };

function CafeDemo({lang, coffee}: Pick<Props, 'lang' | 'coffee'>) {
  const [section, setSection] = useState<'reserve'|'menu'>('reserve');
  const menu = lang === 'es'
    ? [['Espresso de la casa','14 Bs','Doble origen, notas de cacao.'],['Capuchino','22 Bs','Leche texturizada y espresso.'],['Croissant de mantequilla','18 Bs','Horneado cada mañana.']]
    : [['House espresso','Bs 14','Double origin, notes of cocoa.'],['Cappuccino','Bs 22','Textured milk and espresso.'],['Butter croissant','Bs 18','Baked fresh each morning.']];
  return <div className="cafe-demo">
    <nav className="cafe-demo-nav" aria-label={lang === 'es' ? 'Secciones de La Cima' : 'La Cima sections'}>
      <b>La Cima <span>CAFÉ</span></b>
      <div><button type="button" aria-current={section==='reserve'?'page':undefined} onClick={()=>setSection('reserve')}>{lang==='es'?'Reservas':'Bookings'}</button><button type="button" aria-current={section==='menu'?'page':undefined} onClick={()=>setSection('menu')}>{lang==='es'?'Menú':'Menu'}</button></div>
    </nav>
    {section==='reserve' ? <ReservationExplorer lang={lang} coffee={coffee}/> :
      <div className="cafe-demo-menu"><div className="cafe-demo-menu-hero" style={{backgroundImage:`linear-gradient(90deg,#100e09d5,#100e0926),url(${coffee})`}}><span>LA CIMA / CAFÉ</span><h3>{lang==='es'?'Café de especialidad':'Specialty coffee'}</h3><p>{lang==='es'?'Un pequeño momento para disfrutar.':'A little moment to enjoy.'}</p></div><div className="cafe-demo-menu-list"><p className="eyebrow">{lang==='es'?'Nuestra carta':'Our menu'}</p>{menu.map(([name,price,detail])=><div key={name}><div><strong>{name}</strong><span>{price}</span></div><p>{detail}</p></div>)}<button type="button" onClick={()=>setSection('reserve')}>{lang==='es'?'Reservar una mesa':'Book a table'} ↗</button></div></div>}
    <footer className="cafe-demo-foot"><span>La Paz, Bolivia · 08:00–18:00</span><span>LA CIMA / CAFÉ</span></footer>
  </div>;
}

export default function DemoWorkbench({lang,kind,coffee,hoodie,triptych}:Props) {
  const [mode,setMode]=useState<'desktop'|'mobile'>('desktop');
  useEffect(()=>{
    const query=matchMedia('(max-width: 700px)');
    setMode(query.matches?'mobile':'desktop');
  },[]);
  const title=kind==='cafe'?'La Cima':kind==='shop'?'Nébula':'StockPro';
  return <section className="demo-workbench" aria-label={lang==='es'?`Demostración interactiva de ${title}`:`Interactive ${title} demo`}>
    <div className="demo-workbench-bar"><div><span className="demo-live-dot"/><div><strong>{lang==='es'?'Prueba la demo':'Try the demo'}</strong><small>{lang==='es'?'Los cambios duran hasta recargar la página':'Changes last until you reload the page'}</small></div></div><div className="demo-mode-switch" role="group" aria-label={lang==='es'?'Formato de vista':'View format'}><button type="button" aria-pressed={mode==='desktop'} onClick={()=>setMode('desktop')}>{lang==='es'?'Escritorio':'Desktop'}</button><button type="button" aria-pressed={mode==='mobile'} onClick={()=>setMode('mobile')}>{lang==='es'?'Celular':'Phone'}</button></div></div>
    <div className={`demo-stage demo-stage-${mode}`}><div className="demo-device"><div className="demo-device-top" aria-hidden="true"/><div className="demo-app">{kind==='cafe'?<CafeDemo lang={lang} coffee={coffee}/>:kind==='shop'?<ShopDemo lang={lang} hoodie={hoodie} triptych={triptych}/>:<InventoryDemo lang={lang}/>}</div><div className="demo-device-bottom" aria-hidden="true"/></div></div>
  </section>;
}
