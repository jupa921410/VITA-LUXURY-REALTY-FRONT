# Auditoría técnica de SEO e IA — 13 de noviembre de 2026

**Implementación posterior:** los pendientes de código de esta auditoría se resolvieron mediante HTML y sitemap dinámicos en PHP, datos precargados de la API para React, URLs españolas, canónicas y `hreflang`, esquemas de negocio/artículos/propiedades e imágenes sociales. La API real se comprobó localmente con 57 propiedades, 71 agentes y 3 artículos; el sitemap generó 138 URLs bilingües. Las pruebas verifican alta, modificación y retirada sin recompilar. La publicación del nuevo `dist` y la comprobación en cuentas de Search Console/Bing se realizan después: ver [instrucciones de publicación](PUBLICAR-PHP.md). El resto del documento conserva los hallazgos de la versión publicada que se auditó.

Dominio: https://vitaluxuryrealty.com. Se revisaron el código local, el build de producción, las respuestas HTTP públicas, el HTML inicial, robots.txt, el sitemap y las colecciones públicas de la API. No se accedió a Search Console, Bing Webmaster Tools ni a registros del hosting. Permitir indexación no demuestra que una URL ya esté indexada o aparezca en respuestas de IA.

La base SEO de las nueve páginas principales está implementada. La prioridad es entregar contenido real de la API en el HTML inicial y descubrir las fichas y los artículos; añadir más etiquetas por sí solo no resuelve esas carencias.

| Comprobación | Resultado verificado |
| --- | --- |
| Nueve páginas principales publicadas | HTTP 200, canónica propia, descripción, Open Graph, imagen social y Twitter Card. |
| HTML principal | Las nueve rutas contienen contenido prerenderizado y JSON-LD válido. |
| Build local | Un H1, un título, una descripción, una canónica y un bloque JSON-LD por página; títulos únicos. |
| Descripciones locales | Entre 141 y 151 caracteres en las nueve páginas principales. |
| Imágenes locales prerenderizadas | Todas tienen atributo `alt`; las decorativas pueden usar `alt=""`. No se evaluó individualmente la calidad descriptiva de cada texto. |
| Datos estructurados | `Organization`, `WebSite`, `WebPage` y, salvo portada, `BreadcrumbList`. |
| Permiso de indexación | Páginas principales con `index, follow, max-image-preview:large`, sin `X-Robots-Tag` restrictivo observado. |
| robots.txt publicado | HTTP 200, `User-agent: *`, `Allow: /` y referencia al sitemap. |
| Sitemap publicado | HTTP 200 y nueve URLs; sin fichas individuales ni artículos. |
| API pública | Devuelve 57 propiedades y 3 artículos en las colecciones consultadas. |
| HTTP a HTTPS | La portada HTTP devuelve 301 a HTTPS. |
| Normalización de rutas | `/buy/` devuelve 301 a `/buy`. |
| Host www | `/buy?utm_source=seo-check` responde 200 bajo `www`, con canónica sin `www`; no hace la redirección 301 ya preparada en el `.htaccess` local. |
| Ruta inexistente | Devuelve HTTP 404. El archivo `/404.html` responde 200 con `noindex`, lo cual no implica que las rutas desconocidas respondan 200. |
| Acceso básico por user-agent | La portada respondió 200 con HTML principal usando `Googlebot`, `bingbot` y `OAI-SearchBot`. Cambiar el user-agent no verifica acceso desde las IP reales de esos servicios. |
| llms.txt | HTTP 404. No se considera por sí mismo un error de SEO o de indexación. |

## Hallazgos prioritarios

1. **Alta — el HTML inicial del catálogo y de la portada contiene propiedades de respaldo.** La portada publicada enlaza seis slugs de propiedades y `/properties` enlaza ocho. Ninguno coincide con los slugs devueltos por la API actual. Ejemplos: `villa-sole-di-mare`, `the-breakers-ocean-estate`, `aura-crown-penthouse`. El origen está en los respaldos de `src/pages/Home.tsx`, `src/pages/Properties.tsx` y `src/data/properties.ts`: el prerender no ejecuta los efectos que cargan la API. Los buscadores que ejecutan JavaScript pueden recibir después otro contenido; quien lea solo el HTML inicial recibe el respaldo. La solución es prerenderizar o renderizar en servidor datos reales, con una estrategia explícita de actualización.

2. **Alta — las fichas y los artículos no entregan contenido inicial.** Se muestrearon estas URLs públicas:
   - https://vitaluxuryrealty.com/properties/remodeled-3-bedroom-home-on-oversized-corner-lot-in-tampa-7XehfM
   - https://vitaluxuryrealty.com/insights/mercado-inmobiliario-tampa-2026

   Ambas devuelven HTTP 200, unas 2.218 posiciones de texto HTML, título genérico `Property Details | VITA Luxury Realty`, raíz React vacía y ningún `<main>` inicial. El frontend añade contenido y metadatos al resolver la API en el navegador. Conviene entregar título, descripción, canónica, contenido y datos estructurados reales desde el servidor o durante el build, junto con estados 404/410/503 correctos cuando corresponda. El shell local ya tiene el título neutral `Page Details`, pero sigue vacío; el publicado aún usa el título anterior.

3. **Alta — falta descubrimiento de las URLs de contenido real.** El sitemap enumera únicamente las nueve rutas estáticas frente a las 57 propiedades y 3 artículos devueltos por la API. Integrar las URLs públicas vigentes y sus canónicas, excluyendo contenido retirado. Añadir `lastmod` solo cuando exista una fecha de modificación real. La inclusión en el sitemap ayuda al descubrimiento, pero no garantiza indexación.

4. **Media — datos estructurados poco específicos.** `schemaFor` genera el mismo grafo básico para todos los contenidos. Conviene enriquecer el negocio con `RealEstateAgent` y datos de contacto verificados, los artículos con `Article` o `BlogPosting` y las propiedades con el tipo de inmueble y oferta que corresponda a sus datos reales. No inventar direcciones, autores, reseñas, puntuaciones ni fechas. El breadcrumb de los artículos debe incluir también el nivel `Insights`, como ya ocurre con `Properties` para las fichas. [Referencia de Article](https://developers.google.com/search/docs/appearance/structured-data/article), [RealEstateAgent](https://schema.org/RealEstateAgent).

5. **Media — consolidación del host pendiente de publicación.** La versión local de `public/.htaccess` contiene la redirección de `www` a la versión principal. La respuesta publicada consultada sigue siendo 200. Publicar y verificar esa regla en Apache, conservando rutas y parámetros; el preview de Vite no ejecuta `.htaccess`.

6. **Media — español sin URLs independientes indexables.** El selector guarda el idioma en `localStorage` y modifica `lang` en el navegador. El HTML prerenderizado y los metadatos siguen siendo ingleses, sin versiones `/es/...` ni `hreflang`. Si se busca posicionamiento bilingüe, primero crear versiones traducidas con URLs estables, canónicas y metadatos propios, y después enlazarlas con `hreflang`. No añadir alternates a URLs que no existen. [Guía de versiones localizadas](https://developers.google.com/search/docs/specialty/international/localized-versions).

7. **Baja — mejoras de presentación social.** Se utiliza el mismo logo de 1536 × 1024 como imagen social de todas las páginas. Se pueden preparar imágenes de marca y por contenido, completar `twitter:image:alt` y mantener el locale de Open Graph en concordancia con la página. Son mejoras de presentación y accesibilidad, no requisitos que por sí solos determinen indexación.

## Acceso desde buscadores y asistentes de IA

- El `robots.txt` actual no bloquea `OAI-SearchBot`. OpenAI identifica este agente como el de búsqueda; `GPTBot` tiene otra finalidad, asociada a entrenamiento. Sus controles son independientes. El hosting o CDN también debe permitir las IP verificadas del servicio. No se modificaron estas políticas. [Documentación de OpenAI](https://developers.openai.com/api/docs/bots).
- Google indica que las bases del SEO siguen siendo aplicables a sus funciones de IA y que no hay un marcado especial ni un archivo de texto para IA que sea necesario añadir. Por eso la ausencia de `llms.txt` no es la prioridad de este proyecto. [Guía técnica de Google](https://developers.google.com/search/docs/appearance/ai-features).
- Revisar en Search Console el control **Settings → Search generative AI** para confirmar que el dominio no está excluido. La documentación consultada indica que incluir el sitio es la opción predeterminada; no se verificó el valor concreto de esta cuenta. [Control de IA generativa](https://support.google.com/webmasters/answer/16908024).
- La presencia en índices y respuestas no se deduce de las etiquetas: requiere contenido accesible y relevante, además de la selección de cada servicio. No se midieron rankings, citas en respuestas, Core Web Vitals reales ni cobertura del índice.

## Validación realizada

```text
npm.cmd run build             PASS
npm.cmd run lint              PASS, con dos avisos existentes de Fast Refresh
npm.cmd run test:api          PASS, 11 pruebas
node scripts/verify-seo.mjs   PASS, con preview local en 127.0.0.1:4173
```

El verificador cubre diez documentos locales contando el 404: metadatos únicos, canónicas, Open Graph, H1, JSON-LD, assets, rutas HTTP, sitemap y shells dinámicos. Un resultado correcto no significa que las fichas entreguen su contenido en el HTML inicial: el verificador comprueba deliberadamente el shell actual. Los hallazgos anteriores siguen pendientes de implementación o publicación.

La auditoría no modificó la aplicación ni publicó cambios. No se generaron metadatos de verificación ficticios: Search Console y Bing también pueden verificarse por DNS u otros métodos, por lo que no encontrar sus etiquetas en el HTML no demuestra que el dominio no esté verificado.
