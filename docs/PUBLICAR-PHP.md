# Publicar la versión dinámica de VITA Luxury Realty

Esta versión utiliza Apache 2.4 y PHP 8.1 o superior en el dominio raíz. React conserva la interfaz y vuelve a consultar la API; PHP entrega el contenido inicial, los metadatos y el sitemap con datos actuales. Las altas, modificaciones y bajas de propiedades, agentes, testimonios y artículos no requieren un nuevo build del frontend. Los cambios de diseño o código sí requieren recompilar.

## Qué subir

1. Generar y comprobar la distribución:

   ```sh
   npm.cmd run build
   npm.cmd run lint
   npm.cmd run test:api
   npm.cmd run test:seo
   ```

2. Subir **todo el contenido de `dist`** a la raíz pública del dominio. Son imprescindibles `index.php`, `.htaccess`, la carpeta oculta `.seo-templates`, `assets`, `social`, `robots.txt` y `config.json`. Activar la visualización de archivos ocultos en el administrador del hosting.
3. Conservar en el hosting el `config.json` con la URL correcta de la API pública. La dirección actual es `https://admin.vitaluxuryrealty.com/api`. No contiene ni necesita credenciales.
4. Reemplazar el `.htaccess` anterior. Este dirige páginas y `sitemap.xml` a PHP, conserva los assets y redirige `www` al dominio principal. No publicar las plantillas ocultas como URLs independientes ni utilizar únicamente `index.html`.
5. El archivo `sitemap.xml` es ahora **dinámico**: la URL existe aunque no haya un XML físico en `dist`. Una copia antigua del XML en el hosting queda interceptada por la nueva regla; puede retirarse para evitar confusiones. Las reglas también impiden que un antiguo `app.html` se use como respuesta vacía a las fichas.
6. El hosting necesita permitir peticiones HTTPS salientes desde PHP hacia la API, con certificados verificados. Se usa cURL cuando está disponible y, como alternativa, streams HTTPS de PHP. Mantener actualizado el almacén de certificados del hosting; no desactivar la verificación TLS.

## Comprobación después de subir

Ejecutar `npm.cmd run verify:production` desde el proyecto. La comprobación solo hace consultas públicas de lectura. Comprueba HTML real, datos de la API, canónicas, idiomas, JSON-LD, sitemap actualizado, redirección de `www` y errores 404.

También abrir una propiedad y un artículo desde una ventana nueva y usar **Ver código fuente**: el título, la descripción y el texto de ese contenido deben aparecer sin esperar a React. Verificar `/es`, `/es/properties` y una ficha en español. Cambiar una propiedad desde el panel y comprobar que se actualicen su ficha y el sitemap sin volver a subir `dist`.

La configuración entrega 404 o 410 cuando la API confirma que un contenido ya no está disponible. Una caída de la API entrega 503 y `Retry-After: 60`, sin añadir `noindex` por un fallo temporal. Las plantillas privadas están bloqueadas por Apache.

## Search Console y Bing

- Enviar `https://vitaluxuryrealty.com/sitemap.xml` a Google Search Console y Bing Webmaster Tools.
- Inspeccionar la portada, una propiedad, un artículo y una URL española. Revisar el HTML publicado y la canónica elegida por el buscador.
- En Search Console, revisar **Settings → Search generative AI** para confirmar que el dominio no está excluido. No se modificó esta configuración de cuenta.
- Solicitar una nueva indexación de las páginas principales después de comprobar la publicación. La indexación, la posición y las citas en respuestas de IA dependen de cada servicio y no se garantizan por las etiquetas.

## Desarrollo y pruebas

`npm.cmd run dev` conserva Vite y consulta la API desde el navegador. `npm.cmd run preview` utiliza PHP para reproducir el funcionamiento del hosting, en `http://127.0.0.1:4173`. Si PHP no está en el PATH, se puede definir `PHP_BINARY`; en Windows también se reconoce `C:/xampp/php/php.exe`.

Las pruebas SEO levantan su propia API local de prueba y un proceso PHP aislado. Comprueban páginas bilingües, contenido inicial real, alta/cambio/baja sin recompilar, metadatos, datos estructurados, assets, sitemap y estados 301/404/410/503. No publican propiedades ni envían formularios al backend real.

La caché de contenido del frontend PHP está desactivada de forma predeterminada para reflejar inmediatamente los cambios de la API. Si el hosting lo necesita, `VITA_CACHE_TTL` permite configurar un máximo de 300 segundos. Esa decisión implica un retraso máximo equivalente en la actualización. `VITA_API_URL` permite una configuración de servidor alternativa a `config.json`.

En una máquina de desarrollo con autoridades certificadoras adicionales, `PHP_CA_BUNDLE` permite indicar un archivo PEM de confianza para la vista previa. Este ajuste local no se copia a producción y no desactiva TLS.
