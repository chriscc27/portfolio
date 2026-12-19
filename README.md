# Christian Coronel — Portafolio

Portafolio bilingüe (ES/EN) hecho con Astro + React + TypeScript. La portada es mínima y oscura (con modo claro); cada demo se abre en una pestaña nueva con un diseño propio.

## Ejecutar

```powershell
npm ci
npm run dev      # http://127.0.0.1:4321/es/
npm run build
npm run test:e2e  # requiere: npx playwright install chromium
```

## Publicación

El portafolio se publica en [chriscc27.github.io/portfolio/](https://chriscc27.github.io/portfolio/). GitHub Actions comprueba los tipos, genera el sitio y ejecuta las pruebas de Playwright en cada pull request a `main`. Cada push a `main` publica la versión nueva en la misma URL si pasan las verificaciones. El flujo también se puede ejecutar desde la pestaña **Actions**.

## Estructura

- `src/pages/[lang]/index.astro`: portada ES/EN. `src/scripts/home.ts`: animaciones, cursor, tema.
- `src/pages/demos/{cafe,tienda,inventario}.astro`: una página independiente por demo (solo español, mercado boliviano).
- `src/layouts/DemoLayout.astro` + `src/styles/shell.css`: barra común con **Escritorio / Celular** (el modo celular carga la misma demo en un marco de teléfono con `?embed=1`).
- `src/components/CafeApp.tsx`, `ShopApp.tsx`, `StockApp.tsx`: las tres demos. `lib.tsx`: utilidades (Bs, QR de demostración, almacenamiento).
- `src/data/content.ts`: textos de la portada.
- `_backup-v1/`: versión anterior, por si quieres recuperar algo (puedes borrarla).

## Las demos

- **La Cima** (cafetería): carta, reservas con disponibilidad, pedido con delivery por zonas de La Paz, pago QR/efectivo y panel del local.
- **Nébula** (tienda): filtros, variantes, stock por talla, cupones (`LAPAZ10`, `ENVIOGRATIS`), checkout con envío por flota, QR/transferencia/contra entrega y factura NIT.
- **StockPro** (minimarket): panel, caja con factura simulada, productos (CRUD), movimientos, reportes y exportación CSV.

Todo es ficticio: los QR no son escaneables, los pagos y WhatsApp son simulaciones y los datos viven solo en el navegador (localStorage; hay botones para restablecer).
