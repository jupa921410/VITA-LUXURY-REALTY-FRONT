# Indexación: revisión del 12 de noviembre de 2026

## Hallazgos verificados

Se consultaron las respuestas HTTP públicas y el HTML inicial de producción, incluidas las tres URLs que el usuario facilitó del informe de canónicas. No se accedió a la cuenta de Search Console y aún faltan las URLs del aviso `noindex`.

| Recurso | Resultado observado |
| --- | --- |
| Las nueve páginas principales del sitemap | HTTP 200, `index, follow`, canónica propia y sin cabecera `X-Robots-Tag` restrictiva. |
| `robots.txt` | Permite el rastreo y declara el sitemap correcto. |
| `sitemap.xml` | Incluye las nueve páginas principales del dominio sin `www`. |
| `https://www.vitaluxuryrealty.com/`, `/agents` y `/buy` | HTTP 200 con canónica hacia la versión sin `www`: son duplicados consolidados mediante canónica. Las dos primeras figuran en los ejemplos del informe. |
| `https://vitaluxuryrealty.com/properties?location=Davis%20Islands` | HTTP 200, sin `noindex`, con canónica hacia `/properties`. Es una variante filtrada del catálogo y el tercer ejemplo del informe. |
| `/buy/` y `/buy/index.html` | HTTP 301 hacia `/buy`. |
| `/404.html` | Contiene `noindex`, intencional para la página de error. |
| Una ruta desconocida | HTTP 404. |
| Fichas y artículos | Reciben un shell sin canónica de portada; contenido y metadatos finales dependen de JavaScript y de la API. |

Las tres URLs facilitadas son coherentes con “Página alternativa con etiqueta canónica adecuada”: dos variantes del host y un filtro del catálogo. Se conserva la canónica de la versión filtrada hacia `/properties`; la configuración actual concentra la indexación en el catálogo principal y no crea una landing independiente para Davis Islands. Este estado no requiere que las tres variantes se indexen por separado.

## Correcciones preparadas

- La API conserva ahora el estado HTTP en `ApiError`. Fichas y artículos solo emiten `noindex` por contenido ausente cuando la API confirma HTTP 404 o 410. Un fallo de red, de configuración, de permisos, un límite de solicitudes o un error 5xx no se interpreta como eliminación del contenido.
- Las páginas desconocidas mantienen su `noindex`. El respaldo de propiedades de demostración conserva su comportamiento previo.
- Apache redirige el host `www.vitaluxuryrealty.com` mediante 301 a `https://vitaluxuryrealty.com`, conservando ruta y parámetros. La condición solo afecta a ese host; no modifica el subdominio del backend.
- La vista previa reconoce tanto `/properties/:slug` como `/insights/:slug`, igual que las reglas Apache. Antes, una visita directa a un artículo en la vista previa recibía la página 404 con `noindex`.
- El título inicial del shell compartido pasa a ser `Page Details`, válido tanto para artículos como para propiedades.

Evitar un `noindex` erróneo no garantiza indexación: un shell vacío o una pantalla de error también puede ser interpretado como un soft 404. El estado HTTP de una ficha inexistente sigue siendo 200 hasta resolverla en el servidor. Para responder con 404/503 reales y entregar contenido completo sin JavaScript se requiere integración de renderizado con la API en el servidor o durante el build. El sitemap sigue incluyendo solo las nueve rutas principales, sin fichas ni artículos individuales.

## Verificación local

```sh
npm run build
npm run lint
npm run test:api
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
# En otra terminal, con la vista previa en marcha:
node scripts/verify-seo.mjs
```

En PowerShell con scripts de npm deshabilitados, utilizar `npm.cmd`.

Las pruebas de API ejercitan respuestas 404/410, HTML y JSON nulo de error, 403/422/429/500/503, fallo de red, configuración ausente, contenido válido y mensajes de validación. La verificación SEO comprueba las páginas prerenderizadas, la canónica del filtro de Davis Islands y que tanto las fichas como los artículos reciban un shell sin `noindex` ni canónica de portada. La vista previa de Vite no ejecuta `.htaccess`: la nueva redirección de Apache se debe comprobar tras publicar.

## Publicación y Search Console

1. Publicar el contenido completo de `dist`, incluido el archivo oculto `.htaccess`, conservando el `config.json` correcto del hosting. Los cambios locales no actualizan producción.
2. Comprobar que `https://www.vitaluxuryrealty.com/buy?utm_source=check` devuelve 301 hacia `https://vitaluxuryrealty.com/buy?utm_source=check`, y que la URL final devuelve 200 sin bucles.
3. Abrir cada motivo del informe de Search Console y revisar sus URLs de ejemplo. Distinguir las variantes duplicadas y páginas de error de las páginas públicas que sí deben indexarse.
4. En las URLs públicas afectadas, ejecutar **Inspección de URLs → Probar URL publicada** y revisar HTML renderizado, permiso de indexación y canónica. Para ver la canónica seleccionada por Google, consultar los datos de la versión indexada.
5. Tras desplegar y verificar las correcciones, solicitar indexación de las páginas importantes afectadas. Usar **Validar corrección** si el informe ofrece esa opción y las exclusiones eran involuntarias. Las exclusiones intencionales no requieren eliminar sus etiquetas.

Referencias: [informe de indexación de Google](https://support.google.com/webmasters/answer/7440203?hl=es), [uso de noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing), [consolidación de URLs duplicadas](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
