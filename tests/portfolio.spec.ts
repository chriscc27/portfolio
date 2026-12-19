import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const demos = ['cafe', 'tienda', 'inventario'];
const pages = ['/es/', '/en/', ...demos.map(d => `/demos/${d}/`)];

test('routes, links and images resolve; no console errors', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  for (const path of pages) {
    expect((await page.goto(path))?.status()).toBe(200);
    await page.waitForTimeout(400);
    const hrefs = await page.locator('a[href]').evaluateAll(els => els.map(e => e.getAttribute('href')!).filter(h => h.startsWith('/')));
    for (const href of new Set(hrefs.map(h => h.split('#')[0]))) expect((await request.get(href)).status(), href).toBe(200);
  }
  expect(errors).toEqual([]);
});

test('home: demo cards open in a new tab and theme toggles', async ({ page, context }) => {
  await page.goto('/es/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const links = page.locator('.card .open');
  await expect(links).toHaveCount(3);
  for (let i = 0; i < 3; i++) { await expect(links.nth(i)).toHaveAttribute('target', '_blank'); await expect(links.nth(i)).toHaveAttribute('rel', /noopener/); }
  const [popup] = await Promise.all([context.waitForEvent('page'), links.first().click()]);
  await popup.waitForLoadState();
  expect(popup.url()).toContain('/demos/cafe/');
  await popup.close();
  await page.locator('.theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Christian Coronel.');
});

test('cafe: booking, order with QR, and owner panel', async ({ page }) => {
  await page.goto('/demos/cafe/');
  await page.getByRole('button', { name: 'Agregar Capuchino al pedido' }).click();
  await page.getByRole('button', { name: 'Abrir pedido, 1 productos' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Ir a pagar' }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel(/^Nombre/).fill('Ana Rojas');
  await dlg.getByLabel(/^Celular/).fill('71234567');
  await dlg.getByLabel(/^Dirección/).fill('Calle Rosendo Gutiérrez 123');
  await page.getByRole('button', { name: 'Ir a pagar' }).click();
  await expect(page.getByRole('button', { name: 'Confirmar pedido' })).toBeDisabled();
  await page.getByLabel(/Ya realicé el pago/).check();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByText('Mensaje de WhatsApp')).toBeVisible();
  await page.screenshot({ path: 'test-results/cafe-order-done.png' });
  await page.getByRole('button', { name: 'Volver a la carta' }).click();

  // booking: validation then success
  await page.locator('#reservas').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Solicitar reserva' }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
  await page.locator('.cm-slots button:not([disabled])').first().click();
  await page.getByLabel(/^Nombre/).fill('Ana Rojas');
  await page.getByLabel(/^Celular/).fill('12345678');
  await page.getByRole('button', { name: 'Solicitar reserva' }).click();
  await expect(page.getByText('Celular boliviano de 8 dígitos')).toBeVisible();
  await page.getByLabel(/^Celular/).fill('71234567');
  await page.getByRole('button', { name: 'Solicitar reserva' }).click();
  await expect(page.getByText('Solicitud enviada')).toBeVisible();
  await page.screenshot({ path: 'test-results/cafe-booking-done.png' });

  // owner panel shows the new data
  await page.getByRole('button', { name: /Acceso del local/ }).click();
  await expect(page.getByRole('heading', { name: 'Panel de La Cima' })).toBeVisible();
  await page.getByRole('tab', { name: 'Pedidos' }).click();
  await expect(page.locator('.cm-list')).toContainText('Ana Rojas');
  await page.screenshot({ path: 'test-results/cafe-panel.png' });
});

test('shop: filter, variant, cart, coupon, checkout with QR', async ({ page }) => {
  await page.goto('/demos/tienda/');
  await page.getByRole('searchbox', { name: 'Buscar' }).fill('gorra');
  await expect(page.locator('.nb-card')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Buscar' }).fill('');
  await page.getByRole('button', { name: 'Ver Hoodie esencial' }).click();
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.getByRole('alert')).toContainText('Elige una talla');
  await page.getByRole('button', { name: 'Grafito' }).click();
  await page.locator('.nb-sizes button:not([disabled])').first().click();
  await page.screenshot({ path: 'test-results/shop-product.png' });
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await page.getByPlaceholder('Cupón (prueba LAPAZ10)').fill('LAPAZ10');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText(/Cupón LAPAZ10 aplicado/)).toBeVisible();
  await page.screenshot({ path: 'test-results/shop-cart.png' });
  await page.getByRole('button', { name: /Ir a pagar/ }).click();
  await page.getByRole('button', { name: 'Continuar a entrega' }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
  await page.getByLabel(/^Nombre completo/).fill('Luis Mamani');
  await page.getByLabel(/^Celular/).fill('60123456');
  await page.getByRole('button', { name: 'Continuar a entrega' }).click();
  await page.getByLabel('Ciudad').selectOption('Santa Cruz');
  await page.getByLabel('Recogerá (nombre y CI)').fill('Luis Mamani 1234567');
  await page.getByRole('button', { name: 'Continuar a pago' }).click();
  await expect(page.getByRole('button', { name: /Confirmar pedido/ })).toBeDisabled();
  await page.screenshot({ path: 'test-results/shop-pay.png' });
  await page.getByLabel(/Ya realicé el pago/).check();
  await page.getByRole('button', { name: /Confirmar pedido/ }).click();
  await expect(page.getByRole('heading', { name: /Gracias, Luis/ })).toBeVisible();
  await page.screenshot({ path: 'test-results/shop-done.png' });
});

test('inventory: sale decrements stock, validates oversell, edits products', async ({ page }) => {
  await page.goto('/demos/inventario/');
  await page.locator('.sp-side').getByRole('button', { name: 'Caja' }).click();
  await page.getByRole('button', { name: /Agregar Arroz extra 1 kg/ }).click();
  await page.getByRole('button', { name: 'Cobrar', exact: false }).click();
  await expect(page.getByRole('alert')).toContainText('menor al total');
  await page.getByLabel('Efectivo recibido (Bs)').fill('20');
  await page.screenshot({ path: 'test-results/stock-caja.png' });
  await page.getByRole('button', { name: /Cobrar/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Factura simulada');
  await page.getByRole('button', { name: 'Nueva venta' }).click();

  await page.locator('.sp-side').getByRole('button', { name: 'Movimientos' }).click();
  await page.getByLabel('Producto').selectOption({ label: 'Leche entera 1 L (3)' });
  await page.getByRole('radio', { name: 'Salida' }).click();
  await page.getByLabel('Cantidad').fill('9');
  await page.getByRole('button', { name: 'Registrar movimiento' }).click();
  await expect(page.getByRole('alert')).toContainText('No hay suficientes unidades');
  await page.getByRole('radio', { name: 'Entrada' }).click();
  await page.getByLabel('Cantidad').fill('20');
  await page.getByRole('button', { name: 'Registrar movimiento' }).click();
  await expect(page.locator('.sp-feed').first()).toContainText('Leche entera');

  await page.locator('.sp-side').getByRole('button', { name: 'Productos' }).click();
  await page.getByRole('button', { name: 'Agregar producto' }).click();
  await page.getByRole('button', { name: 'Guardar producto' }).click();
  await expect(page.getByRole('dialog').getByRole('alert').first()).toBeVisible();
  await page.getByLabel(/^Producto/).fill('Café molido 250 g');
  await page.getByLabel('SKU').fill('AND-050');
  await page.getByLabel('Costo (Bs)').fill('20');
  await page.getByLabel('Precio (Bs)').fill('28');
  await page.getByLabel('Existencias').fill('10');
  await page.getByRole('button', { name: 'Guardar producto' }).click();
  await expect(page.locator('.sp-table')).toContainText('Café molido 250 g');
  await page.screenshot({ path: 'test-results/stock-productos.png' });
  await page.locator('.sp-side').getByRole('button', { name: 'Reportes' }).click();
  await page.screenshot({ path: 'test-results/stock-reportes.png' });
  await page.locator('.sp-side').getByRole('button', { name: 'Restablecer datos' }).click();
  await page.locator('.sp-side').getByRole('button', { name: 'Productos' }).click();
  await expect(page.locator('.sp-table')).not.toContainText('Café molido 250 g');
});

test('phone mode renders the demo inside a phone frame', async ({ page }) => {
  for (const d of demos) {
    await page.goto(`/demos/${d}/`);
    await page.getByRole('button', { name: 'Celular' }).click();
    const frame = page.frameLocator('#demo-phone iframe');
    await expect(frame.locator('body')).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `test-results/phone-${d}.png` });
    await page.getByRole('button', { name: 'Escritorio' }).click();
    await expect(page.locator('#demo-desktop')).toBeVisible();
  }
});

test('no horizontal overflow on real phones and tablets', async ({ page }) => {
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of pages) {
      await page.goto(path);
      await page.waitForTimeout(500);
      const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, v: innerWidth }));
      expect(w.s, `${path} @${width}`).toBeLessThanOrEqual(w.v);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const d of demos) { await page.goto(`/demos/${d}/`); await page.waitForTimeout(600); await page.screenshot({ path: `test-results/mobile-${d}.png` }); }
  await page.goto('/es/'); await page.waitForTimeout(1500); await page.screenshot({ path: 'test-results/mobile-home.png', fullPage: true });
});

test('accessibility: no serious WCAG A/AA violations', async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    await page.waitForTimeout(600);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(r.violations.map(v => ({ id: v.id, n: v.nodes.slice(0, 3).map(n => n.target) })), path).toEqual([]);
  }
});

test('mobile accessibility including the demo back links', async ({page}) => {
  await page.setViewportSize({width:390,height:820});
  for (const path of pages) {
    await page.goto(path);
    if (path.startsWith('/demos/')) {
      await expect(page.locator('.dbar-back')).toHaveAccessibleName('Volver al portafolio');
    } else {
      await page.locator('.theme-toggle').click();
      await page.locator('.menu').click();
    }
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(result.violations.map(v => v.id), path).toEqual([]);
  }
});

test('root redirects and 404 works', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/es\/$/);
  expect((await page.goto('/no-existe/'))?.status()).toBe(404);
});

test('mobile menu, case study, document search, quote and demo language', async ({ page }) => {
  await page.setViewportSize({width:390,height:820});
  await page.goto('/en/');
  await page.locator('.menu').click();
  await page.locator('#nav a').first().click();
  await expect(page.locator('#nav')).toBeHidden();
  await page.locator('.case summary').first().click();
  await expect(page.getByText(/ARIMA/)).toBeVisible();
  await page.getByRole('searchbox').fill('How long does shipping take?');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.getByText(/Orders arrive/)).toBeVisible();
  await page.locator('[name=person]').fill('Test');
  await page.locator('[name=email]').fill('test@example.com');
  await page.locator('[name=message]').fill('Store & checkout');
  await page.route('https://wa.me/**', route => route.abort());
  const request = page.waitForRequest(req => req.url().startsWith('https://wa.me/'));
  await page.locator('button[value=whatsapp]').click({noWaitAfter:true});
  expect(new URL((await request).url()).searchParams.get('text')).toContain('Store & checkout');
  await page.goto('/demos/cafe/?lang=en');
  await expect(page.locator('.dbar-back')).toHaveAccessibleName('Back to portfolio');
  await page.locator('.dbar-back').click();
  await expect(page).toHaveURL(/en\/#work$/);
  await page.goto('/');
  await expect(page).toHaveURL(/en\/$/);
});
