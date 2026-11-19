import type { ApiProperty } from './content';
import type { Post } from './posts';
import { basePath, localizedPath, localeForPath, type Locale } from './locales';
export const SITE_URL = 'https://vitaluxuryrealty.com';
export const DEFAULT_IMAGE = SITE_URL + '/social/vita-share.png';
export const business = { '@type': 'RealEstateAgent', '@id': SITE_URL + '/#organization', name: 'VITA Luxury Realty', url: SITE_URL + '/', logo: SITE_URL + '/logo.png', image: DEFAULT_IMAGE,
  telephone: '+1-813-412-9468', email: 'yaixy@vitaluxuryrealty.com',
  address: { '@type': 'PostalAddress', streetAddress: '8900 N ARMENAI AVE, STE 206', addressLocality: 'Tampa', addressRegion: 'FL', postalCode: '33604', addressCountry: 'US' },
  areaServed: ['Tampa', 'Clearwater', 'St. Petersburg', 'Tampa Bay'] };
export interface PageSeo { title: string; description: string; image?: string; noindex?: boolean; language?: Locale; property?: ApiProperty; article?: Post }
export const pages: Record<string, PageSeo> = {
  '/': { title: 'Tampa Bay Luxury Real Estate | VITA Luxury Realty', description: 'Discover luxury homes and waterfront residences in Tampa Bay. Connect with VITA Luxury Realty for personalized guidance on buying or selling your home.' },
  '/properties': { title: 'Luxury Homes & Waterfront Estates | VITA Luxury Realty', description: 'Explore the VITA Luxury Realty property collection. Discover waterfront estates and private residences in Florida and request a private showing.' },
  '/buy': { title: 'Buy a Luxury Home in Tampa Bay | VITA Luxury Realty', description: 'Find your next luxury home in Tampa Bay with personalized buyer representation. Discuss waterfront homes, preferred neighborhoods and private showings.' },
  '/sell': { title: 'Sell Your Tampa Bay Luxury Home | VITA Luxury Realty', description: 'Plan the sale of your Tampa Bay luxury home with VITA Luxury Realty. Explore property valuation, tailored marketing and private seller representation.' },
  '/agents': { title: 'Tampa Bay Real Estate Advisors | VITA Luxury Realty', description: 'Meet the VITA Luxury Realty advisory team. Connect with a real estate advisor for personalized assistance buying or selling a home in Tampa Bay.' },
  '/about': { title: 'About Our Tampa Bay Brokerage | VITA Luxury Realty', description: 'Learn about VITA Luxury Realty, our approach to private client service and our commitment to helping buyers and sellers navigate Tampa Bay real estate.' },
  '/insights': { title: 'Florida Luxury Real Estate Insights | VITA Luxury Realty', description: 'Explore property market insights and perspectives from VITA Luxury Realty to inform your next luxury real estate purchase or sale in Florida.' },
  '/contact': { title: 'Contact a Tampa Bay Real Estate Advisor | VITA', description: 'Contact VITA Luxury Realty to discuss buying or selling a property in Tampa Bay. Request a private consultation, property showing or valuation.' },
  '/join-team': { title: 'Real Estate Careers in Tampa Bay | VITA Luxury Realty', description: 'Explore opportunities to join VITA Luxury Realty in Tampa Bay. Tell us about your real estate experience and apply to join our advisory team.' },
};
export const spanishPages: Record<string, PageSeo> = {
  '/': { title: 'Casas de lujo en Tampa Bay | VITA Luxury Realty', description: 'Descubre propiedades y casas frente al agua en Tampa Bay. VITA Luxury Realty te acompaña al comprar o vender con atención personalizada.' },
  '/properties': { title: 'Propiedades en venta en Tampa Bay | VITA Luxury Realty', description: 'Explora propiedades disponibles en Tampa, Clearwater y St. Petersburg. Consulta fotos, precios y características, y solicita una visita privada.' },
  '/buy': { title: 'Compra tu casa en Tampa Bay | VITA Luxury Realty', description: 'Recibe asesoría para comprar una vivienda en Tampa Bay. Define tus necesidades, compara propiedades y coordina visitas con VITA Luxury Realty.' },
  '/sell': { title: 'Vende tu propiedad en Tampa Bay | VITA Luxury Realty', description: 'Consulta cómo preparar, valorar y comercializar tu propiedad en Tampa Bay. Solicita una consulta con el equipo de VITA Luxury Realty.' },
  '/agents': { title: 'Agentes inmobiliarios en Tampa Bay | VITA Luxury Realty', description: 'Conoce al equipo de VITA Luxury Realty y contacta a un asesor para comprar o vender una propiedad en Tampa Bay con atención personalizada.' },
  '/about': { title: 'Nuestra inmobiliaria en Tampa Bay | VITA Luxury Realty', description: 'Conoce VITA Luxury Realty, nuestro enfoque de atención personalizada y cómo acompañamos a compradores y vendedores en el mercado de Tampa Bay.' },
  '/insights': { title: 'Guías y noticias inmobiliarias de Tampa Bay | VITA', description: 'Consulta artículos y perspectivas sobre el mercado inmobiliario de Tampa Bay, la compra de vivienda y la experiencia de vivir en Florida.' },
  '/contact': { title: 'Contacta a VITA Luxury Realty en Tampa Bay', description: 'Habla con un asesor de VITA Luxury Realty sobre compra, venta, valoración o visitas a propiedades en Tampa Bay. Envíanos tu consulta.' },
  '/join-team': { title: 'Únete a nuestro equipo inmobiliario | VITA Luxury Realty', description: 'Explora oportunidades profesionales en VITA Luxury Realty. Comparte tu experiencia y solicita incorporarte a nuestro equipo en Tampa Bay.' },
};
for (const [path, seo] of Object.entries(spanishPages)) pages[localizedPath(path, 'es')] = { ...seo, language: 'es' };
export const notFoundSeo: PageSeo = { title: 'Page Not Found | VITA Luxury Realty', description: 'This page could not be found. Explore the VITA Luxury Realty property collection or contact our team for assistance.', noindex: true };
export function normalizePath(path: string) { return path.replace(/\/+$/, '') || '/'; }
export function canonicalUrl(path: string) { return SITE_URL + normalizePath(path); }
export function propertySeo(property: ApiProperty, language: Locale = 'en'): PageSeo {
  const title = language === 'es' ? property.titleEs || property.title : property.title;
  return { title: title + ' | VITA Luxury Realty', description: ((language === 'es' ? property.descriptionEs : property.descriptionEn) || title).replace(/<[^>]*>/g, '').slice(0, 160),
    image: property.image || undefined, property, language };
}
export function articleSeo(article: Post, language: Locale = 'en'): PageSeo {
  const title = language === 'es' ? article.titleEs || article.title : article.title;
  return { title: title + ' | VITA Luxury Realty', description: ((language === 'es' ? article.metaDescriptionEs || article.excerptEs : article.metaDescriptionEn || article.excerptEn) || title).replace(/<[^>]*>/g, '').slice(0, 160), image: article.featuredImage || undefined, article, language };
}
export function alternateUrls(path: string) {
  return [{ language: 'en-US', url: canonicalUrl(localizedPath(path, 'en')) }, { language: 'es', url: canonicalUrl(localizedPath(path, 'es')) }, { language: 'x-default', url: canonicalUrl(localizedPath(path, 'en')) }];
}
export function schemaFor(path: string, seo: PageSeo) {
  const url = canonicalUrl(path);
  const language = seo.language || localeForPath(path);
  const base = basePath(path);
  const collection = base.startsWith('/properties/') ? '/properties' : base.startsWith('/insights/') ? '/insights' : null;
  const inLanguage = language === 'es' ? 'es' : 'en-US';
  return { '@context': 'https://schema.org', '@graph': [
    business,
    { '@type': 'WebSite', '@id': SITE_URL + '/#website', name: 'VITA Luxury Realty', url: SITE_URL + '/', publisher: { '@id': SITE_URL + '/#organization' } },
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: seo.title, description: seo.description, inLanguage, isPartOf: { '@id': SITE_URL + '/#website' } },
    ...(seo.article ? [{ '@type': 'BlogPosting', '@id': url + '#article', headline: language === 'es' ? seo.article.titleEs || seo.article.title : seo.article.title,
      description: seo.description, image: seo.image, ...(seo.article.publishedAt ? { datePublished: seo.article.publishedAt } : {}),
      publisher: { '@id': business['@id'] }, mainEntityOfPage: { '@id': url + '#webpage' }, inLanguage }] : []),
    ...(seo.property ? [{ '@type': 'RealEstateListing', '@id': url + '#listing', url, name: seo.title.split(' | ')[0], description: seo.description, image: seo.image,
      inLanguage, mainEntity: { '@type': seo.property.type === 'condo' ? 'Apartment' : seo.property.type === 'house' ? 'SingleFamilyResidence' : 'Residence',
        name: seo.title.split(' | ')[0], address: seo.property.location, numberOfBedrooms: seo.property.beds,
        floorSize: { '@type': 'QuantitativeValue', value: seo.property.sqft, unitText: 'sq ft' } },
      offers: { '@type': 'Offer', price: Number(seo.property.price), priceCurrency: 'USD', url, seller: { '@id': business['@id'] } } }] : []),
    ...(base === '/' || seo.noindex ? [] : [{ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: language === 'es' ? 'Inicio' : 'Home', item: canonicalUrl(localizedPath('/', language)) },
      ...(collection ? [{ '@type': 'ListItem', position: 2, name: collection === '/properties' ? (language === 'es' ? 'Propiedades' : 'Properties') : (language === 'es' ? 'Artículos' : 'Insights'), item: canonicalUrl(localizedPath(collection, language)) }] : []),
      { '@type': 'ListItem', position: collection ? 3 : 2, name: seo.title.split(' | ')[0], item: url },
    ] }]),
  ] };
}
