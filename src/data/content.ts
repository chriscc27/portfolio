export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];

export const profile = {
  name: 'Christian Coronel',
  email: 'chriscoronelc27@gmail.com',
  github: 'https://github.com/chriscc27',
  linkedin: 'https://www.linkedin.com/in/chriscc27/',
  location: 'La Paz, Bolivia',
  whatsapp: 'https://wa.me/59175223898',
};

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
export const withBase = (path: string) => basePath + path;
export const cv = (lang: Locale) => withBase('/Christian-Coronel-' + lang.toUpperCase() + '.pdf');
export function quote(lang: Locale, topic: string) {
  const message =
    lang === 'es'
      ? 'Hola Christian, me gustaría cotizar un proyecto de ' + topic + '.'
      : 'Hi Christian, I would like a quote for a project involving ' + topic + '.';
  return profile.whatsapp + '?text=' + encodeURIComponent(message);
}

export const copy = {
  es: {
    title: 'Christian Coronel | Desarrollador Full Stack en Bolivia',
    description:
      'Desarrollador Full Stack en La Paz, Bolivia. Aplicaciones web y móviles, sistemas de gestión e inteligencia artificial. Conoce mis proyectos y solicita una cotización.',
    skip: 'Saltar al contenido',
    nav: ['Proyectos', 'Servicios', 'Demos', 'Sobre mí'],
    contact: 'Hablemos',
    theme: 'Cambiar tema',
    lang: 'Cambiar idioma',
    menu: 'Menú',
    status: 'Disponible para empleo y freelance',
    role: 'Desarrollador Full Stack',
    intro:
      'Desarrollo aplicaciones web y móviles, sistemas de gestión y soluciones con inteligencia artificial.',
    work: 'Ver proyectos',
    resume: 'Descargar CV',
    remote: 'Trabajo remoto',
    notFound: { title: 'Página no encontrada', back: 'Volver al portafolio' },
  },
  en: {
    title: 'Christian Coronel | Full Stack Developer in Bolivia',
    description:
      'Full stack developer in La Paz, Bolivia. Web and mobile apps, business software and AI. Explore my work or request a quote.',
    skip: 'Skip to content',
    nav: ['Projects', 'Services', 'Demos', 'About me'],
    contact: 'Let’s talk',
    theme: 'Toggle theme',
    lang: 'Change language',
    menu: 'Menu',
    status: 'Open to jobs and freelance work',
    role: 'Full Stack Developer',
    intro:
      'I build web and mobile apps, business software and tools powered by artificial intelligence.',
    work: 'View projects',
    resume: 'Download CV',
    remote: 'Remote work',
    notFound: { title: 'Page not found', back: 'Back to portfolio' },
  },
};

export const demos = [
  {
    key: 'cafe',
    name: 'La Cima',
    es: 'Reserva una mesa, haz un pedido y comprueba cómo llega al panel de la cafetería.',
    en: 'Book a table, place an order and check the café dashboard.',
  },
  {
    key: 'tienda',
    name: 'Nébula',
    es: 'Elige talla y color, prueba un cupón y completa una compra con envío.',
    en: 'Pick a size and colour, apply a coupon and check out with shipping.',
  },
  {
    key: 'inventario',
    name: 'StockPro',
    es: 'Registra una venta, revisa las alertas de inventario y exporta un reporte.',
    en: 'Record a sale, check low stock alerts and export a report.',
  },
];
