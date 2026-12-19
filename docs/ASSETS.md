# Recursos visuales

Fecha de creación del encargo: 1 de noviembre de 2026 (America/La_Paz).

Las fotografías se generaron con la herramienta integrada `image_gen` para este portafolio; no se usó el CLI ni una clave API del proyecto. Los originales están en `src/assets/`. Astro genera las versiones WebP y sus tamaños para la web. Los nombres La Cima, Nébula y StockPro identifican conceptos ficticios, no clientes.

La composición actual usa `architecture-v2.png` (diagrama transparente extraído del concepto aprobado), `coffee-v2.png` (fotografía de la cafetería), `cafe-thumbnails-v2.png` (tres miniaturas de la cafetería) y `shop-thumbnails-v2.png` (camiseta, gorra y bolsa). `hoodie.png` se usa en la tienda. Las versiones anteriores se conservan solo como originales de trabajo.

## Café — `src/assets/coffee.png`

Prompt utilizado:

> Use case: photorealistic-natural. Generate a premium editorial photograph for a fictional café website concept in a developer portfolio. Wide landscape 3:2 crop. A handcrafted off-white ceramic cup of cappuccino with meticulous rosetta latte art, on a saucer on a dark honey-brown wooden table. Cup slightly right of center; small artisan croissant behind left, naturally softly out of focus. Warm afternoon sunlight from left, softly blurred contemporary coffee shop with dark wood and a hint of foliage, rich chocolate and caramel tones, realistic coffee crema, beautifully tactile ceramic, controlled highlights and authentic expensive photographic feeling. Eye-level 45-degree camera, close framing, unpretentious. The left third of the image is darker softly blurred negative space suitable for white text placed by the website. Full bleed photo, NO typography, logos, words, branding, watermark, borders or UI. This is a website asset, not a screenshot.

## Prenda — `src/assets/hoodie.png`

Prompt utilizado:

> Use case: product-mockup. Generate an exceptional minimalist fashion ecommerce editorial product photograph, vertical 4:5 crop. One warm ivory oatmeal heavyweight cotton hoodie, elegantly hanging on a light ash-wood hanger from an almost invisible hook against a warm greige plaster wall. Entire hoodie visible, hood neatly shaped, soft realistic drape, fine French terry knit detail and ribbed cuffs, blank front, no printing. Diffused side daylight from upper left creates a long soft shadow to right. Sophisticated quiet luxury wardrobe aesthetic, restrained warm ivory monochrome, ample margin around garment, eye-level centered camera. Only the hoodie and hanger, no human, no typography, no logo, no text, no watermark, no UI. This is a website product image asset, not a screenshot.

## Tipografía e interfaces

- Inter Variable se incluye como archivo local mediante Fontsource. Su licencia se incluye en el paquete instalado; los titulares usan una serif del sistema.
- Los iconos, el favicon, las anotaciones de la ilustración y las pantallas interactivas están construidos en SVG/HTML/CSS y componentes del proyecto.
- La referencia aprobada del mockup está guardada en `docs/design-reference.png`. No se usa como una imagen que sustituya al sitio: la página está implementada con contenido y componentes reales.
