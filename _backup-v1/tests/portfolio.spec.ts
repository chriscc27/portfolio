import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const paths = ['/es/', '/en/', '/es/proyectos/cafeteria/', '/es/proyectos/tienda/', '/es/proyectos/inventario/', '/en/projects/cafe/', '/en/projects/shop/', '/en/projects/inventory/'];

test('all portfolio routes, local links and images resolve', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const path of paths) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', path.startsWith('/es/') ? 'es' : 'en');
    const hrefs = await page.locator('a[href]').evaluateAll(elements => elements.map(el => el.getAttribute('href')!).filter(href => href.startsWith('/')));
    for (const href of new Set(hrefs.map(h => h.split('#')[0]))) expect((await request.get(href)).status(), href).toBe(200);
    const brokenImages = await page.locator('img').evaluateAll(async elements => {
      const images = elements as HTMLImageElement[];
      await Promise.all(images.map(img => img.decode().catch(() => {})));
      return images.filter(img => !img.naturalWidth).map(img => img.src);
    });
    expect(brokenImages).toEqual([]);
    expect(await page.locator('a[href$=".pdf"]').count()).toBe(0);
    expect(await page.locator('a[href^="mailto:"]').first().getAttribute('href')).toBe('mailto:chriscoronelc27@gmail.com');
  }
  expect(errors).toEqual([]);
});

test('language switch preserves the corresponding project', async ({ page }) => {
  await page.goto('/es/');
  await page.locator('.language-switch').getByRole('link', { name: 'EN', exact: true }).click();
  await expect(page).toHaveURL('/en/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('I design what you see.');
  await page.goto('/es/proyectos/tienda/');
  await page.locator('.language-switch').getByRole('link', { name: 'EN', exact: true }).click();
  await expect(page).toHaveURL('/en/projects/shop/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Everyday essentials');
  await page.locator('.language-switch').getByRole('link', { name: 'ES', exact: true }).click();
  await expect(page).toHaveURL('/es/proyectos/tienda/');
});

test('interactive layers respond to keyboard and describe the selected layer', async ({ page }) => {
  await page.goto('/es/');
  const button = page.getByRole('button', { name: '02 Lógica', exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.layer-description')).toContainText('Procesa, valida y conecta.');
});

for (const lang of ['es', 'en']) {
  test(`booking simulation validates and resets (${lang})`, async ({ page }) => {
    await page.goto(lang === 'es' ? '/es/proyectos/cafeteria/' : '/en/projects/cafe/');
    const date = page.locator('input[type="date"]');
    await expect(date).toBeEnabled();
    await page.getByRole('button', { name: lang === 'es' ? 'Cómo funciona' : 'How it works', exact: false }).click();
    await expect(page.locator('.logic-inspector')).toBeVisible();
    await page.locator('select').selectOption('6');
    await expect(page.getByRole('radio', { name: /11:30/ })).toBeDisabled();
    await page.getByRole('button', { name: lang === 'es' ? 'Confirmar reserva' : 'Confirm booking' }).click();
    await expect(page.locator('.booking-success')).toBeVisible();
    await expect(page.locator('.result-confirmed')).toBeVisible();
    await expect(page.locator('.booking-success')).toContainText('6');
    await page.getByRole('button', { name: lang === 'es' ? 'Probar de nuevo' : 'Try again', exact: false }).click();
    await expect(page.locator('.booking-success')).toHaveCount(0);
    await date.fill('2020-01-01');
    await page.getByRole('button', { name: lang === 'es' ? 'Confirmar reserva' : 'Confirm booking' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.locator('.booking-success')).toHaveCount(0);
  });
}

test('shop demo filters products, preserves cart in phone view and completes a sample checkout', async ({ page }) => {
  await page.goto('/es/proyectos/tienda/');
  await page.getByRole('searchbox', { name: 'Buscar' }).fill('hoodie');
  await expect(page.locator('.shop-product-card')).toHaveCount(1);
  await page.locator('.shop-product-card').click();
  await page.getByRole('button', { name: 'L', exact: true }).click();
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await page.getByRole('button', { name: 'Celular' }).click();
  await expect(page.locator('.demo-stage-mobile')).toBeVisible();
  await page.locator('.shop-demo-header').getByRole('button', { name: /Carrito/ }).click();
  await expect(page.locator('.shop-cart-line')).toContainText('Talla: L');
  await page.getByRole('button', { name: 'Añadir una unidad de Hoodie esencial' }).click();
  await expect(page.locator('.shop-order')).toContainText('480 Bs');
  await page.getByRole('button', { name: 'Finalizar compra simulada' }).click();
  await expect(page.locator('.shop-done')).toContainText('Pedido de muestra confirmado');
});

test('inventory demo edits stock, rejects overselling and resets sample data', async ({ page }) => {
  await page.goto('/es/proyectos/inventario/');
  await page.locator('.inv-sidebar').getByRole('button', { name: 'Productos' }).click();
  await page.getByRole('button', { name: 'Agregar producto' }).click();
  const editor = page.locator('.inv-editor');
  await editor.getByLabel('Producto').fill('Té de prueba');
  await editor.getByLabel('SKU').fill('TE-100');
  await editor.getByLabel('Existencias').fill('8');
  await editor.getByLabel('Mínimo').fill('3');
  await editor.getByRole('button', { name: 'Guardar producto' }).click();
  await expect(page.locator('.inv-table')).toContainText('Té de prueba');
  await page.getByRole('button', { name: 'Celular' }).click();
  await expect(page.locator('.demo-stage-mobile')).toBeVisible();
  await page.locator('.inv-sidebar').getByRole('button', { name: 'Movimientos' }).click();
  const form = page.locator('.inv-movement-form');
  await form.getByLabel('Producto').selectOption({ label: 'Té de prueba (8)' });
  await form.getByLabel('Tipo').selectOption('out');
  await form.getByLabel('Cantidad').fill('9');
  await form.getByRole('button', { name: 'Registrar movimiento' }).click();
  await expect(page.getByRole('alert')).toContainText('No hay suficientes unidades');
  await form.getByLabel('Cantidad').fill('3');
  await form.getByRole('button', { name: 'Registrar movimiento' }).click();
  await expect(page.locator('.inv-movement-list').first()).toContainText('Té de prueba');
  await page.locator('.inv-sidebar').getByRole('button', { name: 'Productos' }).click();
  await expect(page.locator('.inv-table').getByRole('row', { name: /Té de prueba/ })).toContainText('5');
  await page.getByRole('button', { name: /Restablecer datos/ }).click();
  await expect(page.locator('.inv-table')).not.toContainText('Té de prueba');
});

test('mobile navigation works and stays within the viewport', async ({ page }) => {
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: innerWidth }));
      expect(dimensions.page, `${path} at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/es/');
  const toggle = page.locator('.mobile-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveAccessibleName('Cerrar navegación');
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await page.locator('#mobile-nav').getByRole('link', { name: 'Perfil' }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/#profile$/);
});

test('WCAG accessibility checks on main pages and concepts', async ({ page }) => {
  for (const path of paths) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations, `${path}: ${JSON.stringify(results.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })))}`).toEqual([]);
  }
});

test('root redirects and unknown pages show a useful 404', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/es/');
  const response = await page.goto('/no-existe/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Esta ruta');
  await expect(page.getByRole('link', { name: 'English portfolio' })).toHaveAttribute('href', '/en/');
});

test('capture desktop and mobile previews', async ({ page }) => {
  for (const [lang, width, height] of [['es',1024,900],['es',1440,1000],['en',1440,1000],['es',390,844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/${lang}/`);
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(img => img.decode().catch(() => {}))); });
    await page.locator('.reservation-explorer').scrollIntoViewIfNeeded();
    await expect(page.locator('input[type="date"]')).toBeEnabled();
    await page.evaluate(() => scrollTo(0,0));
    await page.screenshot({ path: `test-results/${lang}-${width}.png`, fullPage: true });
  }
});

test('capture the three live demos in both formats', async ({ page }) => {
  for (const [slug, name] of [['cafeteria','cafe'],['tienda','shop'],['inventario','inventory']] as const) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/es/proyectos/${slug}/`);
    await expect(page.locator('.demo-workbench')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.demo-workbench').screenshot({ path: `test-results/${name}-desktop.png` });
    await page.getByRole('button', { name: 'Celular' }).click();
    await page.locator('.demo-workbench').screenshot({ path: `test-results/${name}-phone.png` });
  }
});
