<?php
declare(strict_types=1);

// Public, API-backed HTML for Apache/PHP hosting. Never contains API credentials.
// The same document is served to visitors and crawlers; React receives this data too.
final class VitaApiException extends RuntimeException {
    public int $status;
    public function __construct(int $status) { parent::__construct('Public content unavailable'); $this->status = $status; }
}

function vita_escape($value): string { return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function vita_json($value): string { return json_encode($value, JSON_THROW_ON_ERROR | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); }
function vita_short(string $text): string {
    $text = trim(strip_tags($text));
    return function_exists('mb_substr') ? mb_substr($text, 0, 160, 'UTF-8') : substr($text, 0, 160);
}
function vita_base(string $path): string { return preg_replace('~^/es(?=/|$)~', '', $path) ?: '/'; }
function vita_local(string $path, string $language): string { $path = vita_base($path); return $language === 'es' ? '/es' . ($path === '/' ? '' : $path) : $path; }
function vita_url(string $path): string { global $vita_config; return $vita_config['siteUrl'] . $path; }
function vita_image(?string $url): string {
    global $vita_config;
    if (!$url) return $vita_config['defaultImage'];
    if (str_starts_with($url, '/')) return vita_url($url);
    return preg_match('~^https?://~i', $url) ? $url : $vita_config['defaultImage'];
}

function vita_api(string $endpoint) {
    $runtime = json_decode(file_get_contents(__DIR__ . '/config.json'), true, 512, JSON_THROW_ON_ERROR);
    $base = rtrim(getenv('VITA_API_URL') ?: $runtime['apiUrl'], '/');
    if (!filter_var($base, FILTER_VALIDATE_URL) || !in_array(parse_url($base, PHP_URL_SCHEME), ['https', 'http'], true)) throw new VitaApiException(503);
    $url = $base . $endpoint;
    // Short default cache (60 s) so every page view does not become another request to
    // the API host, whose bot protection (Imunify360) blocks bursts. VITA_CACHE_TTL=0 disables it.
    $ttlSetting = getenv('VITA_CACHE_TTL');
    $ttl = max(0, min(300, ($ttlSetting === false || $ttlSetting === '') ? 60 : (int) $ttlSetting));
    $cache = sys_get_temp_dir() . '/vita-public-' . hash('sha256', $url) . '.json';
    $cached = null;
    if ($ttl > 0 && is_file($cache)) {
        $cached = json_decode((string) @file_get_contents($cache), true);
        if (!is_array($cached)) $cached = null;
        elseif (filemtime($cache) > time() - $ttl) return $cached;
    }
    // With caching on, a copy up to one day old is served while the API is blocked or down.
    $stale = fn() => ($cached !== null && filemtime($cache) > time() - 86400) ? $cached : null;
    if (function_exists('curl_init')) {
        $handle = curl_init($url);
        curl_setopt_array($handle, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 20,
            CURLOPT_HTTPHEADER => ['Accept: application/json'], CURLOPT_USERAGENT => 'VITA-Public-Frontend/1.0',
            CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2]);
        $body = curl_exec($handle); $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE); curl_close($handle);
    } else {
        $context = stream_context_create(['http' => ['timeout' => 20, 'ignore_errors' => true, 'header' => "Accept: application/json\r\n"], 'ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
        $body = @file_get_contents($url, false, $context); $status = 0;
        foreach ($http_response_header ?? [] as $header) if (preg_match('~^HTTP/\S+ (\d+)~', $header, $match)) $status = (int) $match[1];
    }
    if (in_array($status, [404, 410], true)) throw new VitaApiException($status);
    if ($status !== 200 || $body === false) { if (($copy = $stale()) !== null) return $copy; throw new VitaApiException(503); }
    // A firewall challenge page is HTML, not JSON.
    try { $value = json_decode($body, true, 512, JSON_THROW_ON_ERROR); } catch (Throwable $error) { if (($copy = $stale()) !== null) return $copy; throw new VitaApiException(503); }
    if (!is_array($value)) { if (($copy = $stale()) !== null) return $copy; throw new VitaApiException(503); }
    if ($ttl > 0) @file_put_contents($cache, vita_json($value), LOCK_EX);
    return $value;
}

function vita_collection(string $endpoint): array {
    $result = vita_api($endpoint);
    $items = array_is_list($result) ? $result : ($result['data'] ?? null);
    if (!is_array($items)) throw new VitaApiException(503);
    // Laravel paginated endpoints are followed without accepting foreign URLs.
    $next = $result['next_page_url'] ?? ($result['links']['next'] ?? null);
    for ($page = 0; $next && $page < 100; $page++) {
        $runtime = json_decode(file_get_contents(__DIR__ . '/config.json'), true);
        $apiBase = rtrim(getenv('VITA_API_URL') ?: $runtime['apiUrl'], '/');
        if (!str_starts_with($next, $apiBase . '/')) throw new VitaApiException(503);
        $result = vita_api(substr($next, strlen($apiBase)));
        if (!isset($result['data']) || !is_array($result['data'])) throw new VitaApiException(503);
        $items = array_merge($items, $result['data']);
        $next = $result['next_page_url'] ?? ($result['links']['next'] ?? null);
    }
    if ($next) throw new VitaApiException(503);
    return $items;
}

function vita_entity_seo(array $entity, string $kind, string $language): array {
    $es = $language === 'es';
    $title = $es ? (($entity['titleEs'] ?? null) ?: $entity['title']) : $entity['title'];
    $description = $kind === 'property'
        ? ($es ? ($entity['descriptionEs'] ?? null) : ($entity['descriptionEn'] ?? null))
        : ($es ? ($entity['metaDescriptionEs'] ?? $entity['excerptEs'] ?? null) : ($entity['metaDescriptionEn'] ?? $entity['excerptEn'] ?? null));
    return ['title' => $title . ' | VITA Luxury Realty', 'description' => vita_short($description ?: $title),
        'image' => $entity[$kind === 'property' ? 'image' : 'featuredImage'] ?? null, 'language' => $language, $kind => $entity];
}

function vita_schema(string $path, array $seo, string $language): array {
    global $vita_config;
    $url = vita_url($path); $base = vita_base($path); $es = $language === 'es'; $locale = $es ? 'es' : 'en-US';
    $business = $vita_config['business']; $site = $vita_config['siteUrl'];
    $graph = [$business,
        ['@type' => 'WebSite', '@id' => $site . '/#website', 'name' => 'VITA Luxury Realty', 'url' => $site . '/', 'publisher' => ['@id' => $business['@id']]],
        ['@type' => 'WebPage', '@id' => $url . '#webpage', 'url' => $url, 'name' => $seo['title'], 'description' => $seo['description'], 'inLanguage' => $locale, 'isPartOf' => ['@id' => $site . '/#website']]];
    if (isset($seo['article'])) {
        $article = $seo['article'];
        $node = ['@type' => 'BlogPosting', '@id' => $url . '#article', 'headline' => $es ? (($article['titleEs'] ?? null) ?: $article['title']) : $article['title'],
            'description' => $seo['description'], 'image' => vita_image($seo['image'] ?? null), 'inLanguage' => $locale,
            'publisher' => ['@id' => $business['@id']], 'mainEntityOfPage' => ['@id' => $url . '#webpage']];
        if (!empty($article['publishedAt'])) $node['datePublished'] = $article['publishedAt'];
        if (!empty($article['updatedAt'])) $node['dateModified'] = $article['updatedAt'];
        $graph[] = $node;
    }
    if (isset($seo['property'])) {
        $property = $seo['property'];
        $graph[] = ['@type' => 'RealEstateListing', '@id' => $url . '#listing', 'url' => $url, 'name' => explode(' | ', $seo['title'])[0],
            'description' => $seo['description'], 'image' => vita_image($seo['image'] ?? null), 'inLanguage' => $locale,
            'mainEntity' => ['@type' => $property['type'] === 'house' ? 'SingleFamilyResidence' : ($property['type'] === 'condo' ? 'Apartment' : 'Residence'),
                'name' => explode(' | ', $seo['title'])[0], 'address' => $property['location'], 'numberOfBedrooms' => $property['beds'],
                'floorSize' => ['@type' => 'QuantitativeValue', 'value' => $property['sqft'], 'unitText' => 'sq ft']],
            'offers' => ['@type' => 'Offer', 'price' => (float) $property['price'], 'priceCurrency' => 'USD', 'url' => $url, 'seller' => ['@id' => $business['@id']]]];
    }
    if ($base !== '/' && empty($seo['noindex'])) {
        $crumbs = [['@type' => 'ListItem', 'position' => 1, 'name' => $es ? 'Inicio' : 'Home', 'item' => vita_url(vita_local('/', $language))]];
        $collection = str_starts_with($base, '/properties/') ? '/properties' : (str_starts_with($base, '/insights/') ? '/insights' : null);
        if ($collection) $crumbs[] = ['@type' => 'ListItem', 'position' => 2, 'name' => $collection === '/properties' ? ($es ? 'Propiedades' : 'Properties') : ($es ? 'Artículos' : 'Insights'), 'item' => vita_url(vita_local($collection, $language))];
        $crumbs[] = ['@type' => 'ListItem', 'position' => count($crumbs) + 1, 'name' => explode(' | ', $seo['title'])[0], 'item' => $url];
        $graph[] = ['@type' => 'BreadcrumbList', 'itemListElement' => $crumbs];
    }
    return ['@context' => 'https://schema.org', '@graph' => $graph];
}

function vita_head(string $path, array $seo, string $language): string {
    $es = $language === 'es'; $url = vita_url($path); $image = vita_image($seo['image'] ?? null);
    $head = '<title>' . vita_escape($seo['title']) . '</title><meta name="description" content="' . vita_escape($seo['description']) . '"><meta name="robots" content="' . (!empty($seo['noindex']) ? 'noindex, follow' : 'index, follow, max-image-preview:large') . '"><link rel="canonical" href="' . vita_escape($url) . '">';
    foreach (['type' => isset($seo['article']) ? 'article' : 'website', 'site_name' => 'VITA Luxury Realty', 'title' => $seo['title'], 'description' => $seo['description'], 'url' => $url, 'locale' => $es ? 'es_US' : 'en_US', 'image' => $image, 'image:alt' => $seo['title']] as $key => $value) $head .= '<meta property="og:' . $key . '" content="' . vita_escape($value) . '">';
    foreach (['card' => 'summary_large_image', 'title' => $seo['title'], 'description' => $seo['description'], 'image' => $image, 'image:alt' => $seo['title']] as $key => $value) $head .= '<meta name="twitter:' . $key . '" content="' . vita_escape($value) . '">';
    if (empty($seo['noindex'])) foreach (['en-US' => 'en', 'es' => 'es', 'x-default' => 'en'] as $locale => $target) $head .= '<link rel="alternate" hreflang="' . $locale . '" href="' . vita_escape(vita_url(vita_local($path, $target))) . '">';
    return $head . '<script id="seo-schema" type="application/ld+json">' . vita_json(vita_schema($path, $seo, $language)) . '</script>';
}

function vita_property_cards(array $properties, string $language, bool $featured = false): string {
    $es = $language === 'es'; $cards = '';
    foreach ($properties as $property) {
        $title = $es ? (($property['titleEs'] ?? null) ?: $property['title']) : $property['title'];
        $url = vita_local('/properties/' . rawurlencode($property['slug']), $language);
        $image = vita_image(($property['imageThumb'] ?? null) ?: ($property['image'] ?? null));
        $cards .= '<article class="gold-glass-card overflow-hidden rounded-sm flex flex-col"><a href="' . vita_escape($url) . '"><img src="' . vita_escape($image) . '" alt="' . vita_escape($title) . '" loading="lazy" decoding="async" width="900" height="600" class="w-full aspect-[3/2] object-cover"><div class="p-6 space-y-3"><p class="text-xs text-[#f0dda6]">' . vita_escape($property['location']) . '</p><h3 class="display text-2xl text-white">' . vita_escape($title) . '</h3><p class="display text-xl">$' . number_format((float) $property['price']) . '</p><p class="text-sm text-white/70">' . vita_escape($property['beds']) . ($es ? ' habitaciones / ' : ' beds / ') . vita_escape($property['baths']) . ($es ? ' baños / ' : ' baths / ') . number_format((float) $property['sqft']) . ($es ? ' pies²' : ' sq ft') . '</p><span class="text-[#f0dda6]">' . ($es ? 'Ver propiedad' : 'View property details') . ' →</span></div></a></article>';
    }
    if (!$cards) $cards = '<p role="status" class="col-span-full text-white/75">' . ($es ? 'No hay propiedades disponibles para esta selección.' : 'No properties are currently available for this selection.') . '</p>';
    return $featured && !$es ? $cards : '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">' . $cards . '</div>';
}

function vita_post_cards(array $posts, string $language): string {
    $es = $language === 'es'; $html = '<div class="grid grid-cols-1 md:grid-cols-2 gap-8">';
    foreach ($posts as $post) {
        $title = $es ? (($post['titleEs'] ?? null) ?: $post['title']) : $post['title'];
        $html .= '<article class="gold-glass-card overflow-hidden"><a href="' . vita_escape(vita_local('/insights/' . rawurlencode($post['slug']), $language)) . '"><img src="' . vita_escape(vita_image($post['featuredImage'] ?? null)) . '" alt="' . vita_escape($title) . '" loading="lazy" class="aspect-video w-full object-cover"><div class="p-6 space-y-4"><h3 class="display text-2xl">' . vita_escape($title) . '</h3><p class="text-white/75">' . vita_escape($es ? ($post['excerptEs'] ?? '') : ($post['excerptEn'] ?? '')) . '</p><time datetime="' . vita_escape($post['publishedAt'] ?? '') . '">' . vita_escape($post['publishedAt'] ?? '') . '</time><p class="text-[#f0dda6]">' . ($es ? 'Leer artículo' : 'Read article') . ' →</p></div></a></article>';
    }
    return $html . '</div>';
}

function vita_agent_cards(array $agents, string $language): string {
    $es = $language === 'es'; $html = '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">';
    foreach ($agents as $agent) {
        $html .= '<article class="gold-glass-card overflow-hidden"><img src="' . vita_escape(vita_image(($agent['photo_thumb_url'] ?? null) ?: ($agent['photo_url'] ?? null))) . '" alt="' . vita_escape($agent['name']) . '" loading="lazy" decoding="async" width="480" height="640" class="aspect-[3/4] w-full object-cover"><div class="p-6 space-y-3"><h3 class="display text-2xl">' . vita_escape($agent['name']) . '</h3><p>' . vita_escape($es ? 'Equipo inmobiliario de VITA' : ($agent['title'] ?? 'Real Estate Advisor')) . '</p>';
        if (!$es && !empty($agent['bio'])) $html .= '<p class="text-sm text-white/70">' . vita_escape($agent['bio']) . '</p>';
        $phone = $agent['contact']['phone'] ?? $agent['contact']['whatsapp'] ?? '';
        if ($phone) $html .= '<a class="luxury-btn-outline" href="tel:' . vita_escape(preg_replace('/[^+0-9]/', '', $phone)) . '">' . ($es ? 'LLAMAR' : 'CALL') . '</a>';
        $html .= '</div></article>';
    }
    return $html . '</div>';
}

function vita_detail_main(array $entity, string $kind, string $language): string {
    $es = $language === 'es'; $title = $es ? (($entity['titleEs'] ?? null) ?: $entity['title']) : $entity['title'];
    $collection = $kind === 'property' ? '/properties' : '/insights';
    $html = '<main class="bg-[#0C1730] text-white min-h-screen pt-40 pb-24 px-6"><article class="section-container max-w-5xl mx-auto space-y-8"><a class="text-[#f0dda6]" href="' . vita_escape(vita_local($collection, $language)) . '">← ' . ($es ? 'Volver' : 'Back') . '</a><h1 class="display text-3xl sm:text-5xl">' . vita_escape($title) . '</h1>';
    if ($kind === 'property') {
        $html .= '<p>' . vita_escape($entity['location']) . '</p><p class="display text-3xl">$' . number_format((float) $entity['price']) . '</p><img class="w-full max-h-[40rem] object-contain" fetchpriority="high" decoding="async" src="' . vita_escape(vita_image($entity['image'] ?? null)) . '" alt="' . vita_escape($title) . '"><p>' . vita_escape($entity['beds']) . ($es ? ' habitaciones / ' : ' bedrooms / ') . vita_escape($entity['baths']) . ($es ? ' baños / ' : ' bathrooms / ') . number_format((float) $entity['sqft']) . ($es ? ' pies²' : ' sq ft') . '</p><h2 class="display text-3xl">' . ($es ? 'Descripción de la propiedad' : 'Property description') . '</h2><p class="whitespace-pre-wrap leading-relaxed text-white/80">' . vita_escape($es ? (($entity['descriptionEs'] ?? null) ?: ($entity['descriptionEn'] ?? '')) : $entity['descriptionEn']) . '</p><ul class="grid sm:grid-cols-2 gap-3">';
        foreach (($es ? (($entity['featuresEs'] ?? []) ?: ($entity['featuresEn'] ?? [])) : $entity['featuresEn']) ?? [] as $feature) $html .= '<li>✓ ' . vita_escape($feature) . '</li>';
        $html .= '</ul><a class="luxury-btn-primary" href="' . vita_escape(vita_local('/contact', $language) . '?property=' . rawurlencode($title)) . '">' . ($es ? 'SOLICITAR VISITA PRIVADA' : 'REQUEST PRIVATE SHOWING') . '</a>';
    } else {
        if (!empty($entity['publishedAt'])) $html .= '<time datetime="' . vita_escape($entity['publishedAt']) . '">' . vita_escape($entity['publishedAt']) . '</time>';
        if (!empty($entity['featuredImage'])) $html .= '<img class="w-full max-h-[32rem] object-cover" src="' . vita_escape(vita_image($entity['featuredImage'])) . '" alt="' . vita_escape($title) . '">';
        $text = $es ? (($entity['contentEs'] ?? null) ?: ($entity['contentEn'] ?? '')) : $entity['contentEn'];
        $html .= '<div class="whitespace-pre-wrap leading-loose text-white/80">' . vita_escape($text ?? '') . '</div>';
    }
    return $html . '</article></main>';
}

function vita_sitemap(): void {
    global $vita_config;
    $entries = [];
    foreach (array_keys($vita_config['pages']) as $path) $entries[$path] = null;
    foreach (['properties' => '/properties/', 'posts' => '/insights/'] as $endpoint => $prefix) foreach (vita_collection('/' . $endpoint) as $entity) {
        if (empty($entity['slug']) || !preg_match('/^[a-zA-Z0-9_-]+$/', $entity['slug'])) continue;
        $modified = $entity['updatedAt'] ?? ($endpoint === 'posts' ? ($entity['publishedAt'] ?? null) : null);
        foreach (['en', 'es'] as $language) $entries[vita_local($prefix . $entity['slug'], $language)] = $modified;
    }
    header('Content-Type: application/xml; charset=UTF-8'); header('Cache-Control: no-cache');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
    foreach ($entries as $path => $modified) {
        echo '<url><loc>' . vita_escape(vita_url($path)) . '</loc>';
        if ($modified && preg_match('/^\d{4}-\d{2}-\d{2}(?:T.*)?$/', $modified) && strtotime($modified) !== false) echo '<lastmod>' . vita_escape($modified) . '</lastmod>';
        foreach (['en-US' => 'en', 'es' => 'es', 'x-default' => 'en'] as $locale => $language) echo '<xhtml:link rel="alternate" hreflang="' . $locale . '" href="' . vita_escape(vita_url(vita_local($path, $language))) . '"/>';
        echo '</url>';
    }
    echo '</urlset>';
}

function vita_document(string $path, string $language, array $seo, array $content, string $template, ?string $main = null): void {
    $file = __DIR__ . '/.seo-templates/' . $language . '/' . $template . '.html';
    if (!is_file($file)) throw new RuntimeException('Missing build template');
    $html = file_get_contents($file);
    $html = preg_replace_callback('~<!--VITA_HEAD-->.*?<!--/VITA_HEAD-->~s', fn() => vita_head($path, $seo, $language), $html);
    if ($main !== null) $html = preg_replace_callback('~<!--VITA_MAIN-->.*?<!--/VITA_MAIN-->~s', fn() => $main, $html);
    foreach (['featured', 'properties', 'agents', 'posts', 'testimonials', 'property-count'] as $slot) {
        $replacement = $slot === 'property-count' ? (string) count($content['properties'] ?? []) : '';
        if ($slot === 'featured') $replacement = vita_property_cards($content['featuredProperties'] ?? [], $language, true);
        if ($slot === 'properties') {
            $properties = $content['properties'] ?? [];
            foreach (['location', 'type'] as $filter) if (!empty($_GET[$filter]) && is_string($_GET[$filter])) $properties = array_values(array_filter($properties, fn($property) => stripos($property[$filter] ?? '', $_GET[$filter]) !== false));
            $replacement = vita_property_cards($properties, $language);
        }
        if ($slot === 'agents') $replacement = vita_agent_cards($content['agents'] ?? [], $language);
        if ($slot === 'posts') $replacement = vita_post_cards($content['posts'] ?? [], $language);
        if ($slot === 'testimonials' && !empty($content['testimonials'])) {
            $replacement = '<section class="luxury-section"><div class="section-container"><h2 class="display text-3xl">' . ($language === 'es' ? 'Experiencias con VITA' : 'Experiences with VITA') . '</h2><div class="grid md:grid-cols-3 gap-6 mt-8">';
            foreach ($content['testimonials'] as $item) if (in_array($item['type'], ['photo', 'image'], true)) $replacement .= '<figure><img class="w-full aspect-[3/2] object-cover" loading="lazy" src="' . vita_escape(vita_image($item['src'])) . '" alt="' . vita_escape($item['alt'] ?? 'VITA Luxury Realty') . '"><figcaption>' . vita_escape(($language === 'es' ? $item['captionEs'] : $item['captionEn']) ?? '') . '</figcaption></figure>';
            $replacement .= '</div></div></section>';
        }
        $html = preg_replace_callback('~<template data-vita-slot="' . $slot . '"[^>]*></template>~', fn() => $replacement, $html);
    }
    // Only data is embedded; React still revalidates it against the public API.
    $html = str_replace('<!--VITA_CONTENT-->', '<script id="site-content" type="application/json">' . vita_json($content) . '</script>', $html);
    $html = str_replace('<!--VITA_COUNT-->', (string) count($content['properties'] ?? []), $html);
    header('Content-Type: text/html; charset=UTF-8'); header('Cache-Control: no-cache');
    echo $html;
}

$vita_path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
// Allow PHP's development server to serve only real, public build assets.
if (PHP_SAPI === 'cli-server') {
    $asset = realpath(__DIR__ . rawurldecode($vita_path));
    if ($asset && str_starts_with($asset, __DIR__ . DIRECTORY_SEPARATOR) && is_file($asset) && !preg_match('~/(?:\.[^/]+|index\.(?:php|html))(?:/|$)~', $vita_path)) return false;
}
$vita_language = preg_match('~^/es(?:/|$)~', $vita_path) ? 'es' : 'en';
try {
    $vita_config = json_decode(file_get_contents(__DIR__ . '/.seo-templates/config.json'), true, 512, JSON_THROW_ON_ERROR);
    if (preg_match('~(?:^|/)\.[^/]+~', $vita_path) || !preg_match('~^/[a-zA-Z0-9_/-]*(?:\.html|\.xml|\.php)?$~', $vita_path)) throw new VitaApiException(404);
    $normalized = preg_replace('~/index\.(?:html|php)$~', '', $vita_path);
    $normalized = rtrim($normalized, '/') ?: '/';
    if ($normalized !== $vita_path) { header('Location: ' . $normalized . (!empty($_SERVER['QUERY_STRING']) ? '?' . $_SERVER['QUERY_STRING'] : ''), true, 301); exit; }
    if ($vita_path === '/sitemap.xml') { vita_sitemap(); exit; }
    if ($vita_path === '/404.html') throw new VitaApiException(404);
    $base = vita_base($vita_path); $content = []; $main = null;
    if (isset($vita_config['pages'][$vita_path])) {
        $seo = $vita_config['pages'][$vita_path]; $template = $base === '/' ? 'home' : substr($base, 1);
        if ($base === '/') {
            $content['featuredProperties'] = array_slice(vita_collection('/properties?featured=1&limit=3'), 0, 3);
            try { $content['testimonials'] = vita_collection('/testimonios-media'); } catch (Throwable $ignored) { $content['testimonials'] = []; }
        }
        if ($base === '/properties') $content['properties'] = vita_collection('/properties');
        if ($base === '/agents') $content['agents'] = vita_collection('/real-estate-agents');
        if ($base === '/insights') $content['posts'] = vita_collection('/posts');
    } elseif (preg_match('~^/(properties|insights)/([a-zA-Z0-9_-]+)$~', $base, $matches)) {
        $kind = $matches[1] === 'properties' ? 'property' : 'article';
        $entity = vita_api(($kind === 'property' ? '/properties/' : '/posts/') . rawurlencode($matches[2]));
        if (empty($entity['title']) || empty($entity['slug']) || $entity['slug'] !== $matches[2]) throw new VitaApiException(503);
        $seo = vita_entity_seo($entity, $kind, $vita_language);
        $content[$kind === 'property' ? 'properties' : 'posts'] = [$entity];
        $template = $kind; $main = vita_detail_main($entity, $kind, $vita_language);
    } else throw new VitaApiException(404);
    vita_document($vita_path, $vita_language, $seo, $content, $template, $main);
} catch (Throwable $error) {
    $status = $error instanceof VitaApiException ? $error->status : 503;
    http_response_code($status);
    if ($status === 503) header('Retry-After: 60');
    if (!isset($vita_config)) { header('Content-Type: text/plain; charset=UTF-8'); echo 'Website temporarily unavailable. Please retry shortly.'; exit; }
    $es = $vita_language === 'es';
    $seo = ['title' => ($status === 503 ? ($es ? 'Contenido temporalmente no disponible' : 'Content Temporarily Unavailable') : ($es ? 'Página no encontrada' : 'Page Not Found')) . ' | VITA Luxury Realty',
        'description' => $es ? 'Consulta nuestro catálogo o contacta al equipo de VITA Luxury Realty.' : 'Explore our property collection or contact VITA Luxury Realty.', 'noindex' => $status !== 503];
    $main = '<main class="pt-40 pb-24 px-6 min-h-[60vh] text-center"><h1 class="display text-4xl">' . vita_escape(explode(' | ', $seo['title'])[0]) . '</h1><p class="my-6">' . vita_escape($seo['description']) . '</p><a class="luxury-btn-primary" href="' . vita_local('/properties', $vita_language) . '">' . ($es ? 'VER PROPIEDADES' : 'VIEW PROPERTIES') . '</a></main>';
    vita_document($vita_path, $vita_language, $seo, [], '404', $main);
}
