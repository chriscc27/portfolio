const root = document.documentElement;
const es = root.lang === 'es';
const menu = document.querySelector<HTMLButtonElement>('.menu')!;
function setMenu(open: boolean) {
  menu.setAttribute('aria-expanded', String(open));
  const nav = document.querySelector('#nav')!;
  nav.classList.toggle('visible', open);
  if (open) nav.querySelector('a')?.focus({ preventScroll: true });
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', (event) => {
  if (!(event.target as Element).closest('.menu')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', (event) => {
  if (!(event.target as Element).closest('header')) setMenu(false);
});
document.querySelector('.theme-toggle')!.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('cc-theme', root.dataset.theme);
  } catch {}
});
try {
  localStorage.setItem('cc-lang', root.lang);
} catch {}
document.querySelectorAll<HTMLAnchorElement>('.languages a').forEach((link) => {
  link.addEventListener('click', () => (link.hash = location.hash));
});

// Store only aggregate interaction counts on this device.
function count(event: string) {
  try {
    const key = 'cc-count:' + event;
    localStorage.setItem(key, String(Number(localStorage.getItem(key)) + 1));
  } catch {}
}
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLElement>('[data-event]');
  if (link?.dataset.event) count(link.dataset.event);
});
document.querySelectorAll('.case').forEach((item) =>
  item.addEventListener('toggle', () => {
    if (item.hasAttribute('open')) count('project');
  }),
);
const copyButton = document.querySelector<HTMLButtonElement>('.copy');
copyButton?.addEventListener('click', async () => {
  const status = document.querySelector('output')!;
  try {
    await navigator.clipboard.writeText(copyButton.dataset.email!);
    status.textContent = es ? 'Correo copiado' : 'Address copied';
    count('copy');
  } catch {
    status.textContent = es ? 'Copia la dirección manualmente.' : 'Copy the address manually.';
  }
});
const inquiry = document.querySelector<HTMLFormElement>('#inquiry');
inquiry?.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(inquiry);
  const message = inquiry.querySelector('textarea')!;
  if (!message.value.trim()) {
    message.setCustomValidity(es ? 'Escribe un mensaje.' : 'Enter a message.');
    message.reportValidity();
    message.oninput = () => message.setCustomValidity('');
    return;
  }
  const budget = data.get('budget');
  const body = [
    (es ? 'Hola Christian, soy ' : 'Hi Christian, I’m ') +
      data.get('person') +
      ' (' +
      data.get('email') +
      ').',
    data.get('topic'),
    message.value.trim(),
    budget ? (es ? 'Presupuesto: ' : 'Budget: ') + budget : '',
  ]
    .join('\n\n')
    .trim();
  const mail = (event.submitter as HTMLButtonElement)?.value === 'email';
  count(mail ? 'draft-email' : 'draft-whatsapp');
  const url = mail
    ? 'mailto:' +
      inquiry.dataset.email +
      '?subject=' +
      encodeURIComponent(String(data.get('topic'))) +
      '&body='
    : inquiry.dataset.wa + '?text=';
  location.href = url + encodeURIComponent(body);
});
