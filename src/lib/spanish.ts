import type { Locale } from './locales';

const labels: Record<string, string> = {
  'PRIVATE MARKET DISPATCH': 'NOVEDADES DEL MERCADO', Receive: 'Recibe', confidential: 'información confidencial',
  'off-market intelligence & curated Florida estates.': 'del mercado y propiedades seleccionadas en Florida.',
  'CONTACT ADVISORY': 'CONTACTA A UN ASESOR',
  'Tampa Bay’s luxury real estate advisory. Curating singular architectural masterpieces, waterfront sanctuaries, and confidential off-market acquisitions with uncompromising distinction.': 'Asesoría inmobiliaria en Tampa Bay. Propiedades residenciales, viviendas frente al agua y atención personalizada para compradores y vendedores.',
  'Strict Confidentiality Guaranteed': 'Atención confidencial', '$2.4B+ Florida Portfolio': 'Cartera inmobiliaria en Florida',
  Navigation: 'Navegación', 'THE COLLECTION': 'PROPIEDADES', 'PRIVATE ACQUISITION': 'COMPRA DE PROPIEDADES',
  'VALUATION & LISTING': 'VALORACIÓN Y VENTA', 'PRIVATE ADVISORS': 'NUESTROS ASESORES', 'JOIN THE VITA TEAM': 'ÚNETE A VITA',
  'OUR HERITAGE': 'NUESTRA HISTORIA', 'MARKET INTELLIGENCE': 'GUÍAS DEL MERCADO', 'Prime Destinations': 'Zonas destacadas',
  'Tampa & South Tampa': 'Tampa y South Tampa', 'Tampa Bay Waterfront': 'Propiedades frente al agua', 'Private Offices': 'Nuestras oficinas',
  'REQUEST CONSULTATION': 'SOLICITA UNA CONSULTA', 'JOIN THE TEAM': 'ÚNETE AL EQUIPO',
  'VITA LUXURY REALTY LLC. ALL RIGHTS RESERVED.': 'VITA LUXURY REALTY LLC. TODOS LOS DERECHOS RESERVADOS.',
  'PRIVACY POLICY': 'POLÍTICA DE PRIVACIDAD', 'TERMS OF SERVICE': 'TÉRMINOS DEL SERVICIO', 'EQUAL HOUSING OPPORTUNITY': 'IGUALDAD DE OPORTUNIDADES DE VIVIENDA',
  'PORTFOLIO NOTICE': 'INFORMACIÓN DE LA PROPIEDAD', 'RETURN TO THE COLLECTION': 'VOLVER A LAS PROPIEDADES',
  'BACK TO COLLECTION': 'VOLVER A LAS PROPIEDADES', 'ACQUISITION VALUATION': 'PRECIO DE LA PROPIEDAD', 'MEDIA UNAVAILABLE': 'CONTENIDO NO DISPONIBLE',
  '360 TOUR': 'RECORRIDO 360', '360° TOUR': 'RECORRIDO 360°', Bedrooms: 'Habitaciones', Bathrooms: 'Baños', 'Interior SQ FT': 'Superficie interior (pies²)',
  'Fee Simple': 'Pleno dominio', 'Deeded Ownership': 'Titularidad de la propiedad', 'ARCHITECTURAL STATEMENT': 'DESCRIPCIÓN DE LA PROPIEDAD',
  'ESTATE SPECIFICATIONS': 'CARACTERÍSTICAS', 'Curated Amenities': 'Servicios y características', 'CONFIDENTIALITY & ACCESS PROTOCOL': 'CONFIDENCIALIDAD Y ACCESO',
  'Full architectural blueprints, elevation plans, property disclosures, and private security parameters for': 'Consulta con el asesor la documentación y las condiciones de acceso de',
  'are accessible exclusively to verified principals or their legal representatives.': 'antes de coordinar una visita.',
  'TAMPA BAY HEADQUARTERS': 'OFICINA EN TAMPA BAY', 'Direct Client Advisory Desk': 'Atención directa al cliente',
  'Mon – Sat: 9:00 AM – 7:00 PM EST': 'Lunes a sábado: 9:00–19:00, hora del Este',
  'NDA & POF Required Prior to On-Site Inspection': 'Consulta los requisitos de documentación antes de la visita',
  'SHARE': 'COMPARTIR', 'LINK COPIED': 'ENLACE COPIADO', 'Loading residence...': 'Cargando propiedad…', 'Residence Not Located': 'Propiedad no encontrada',
  'Residence Temporarily Unavailable': 'Propiedad temporalmente no disponible', 'Article unavailable': 'Artículo no disponible',
};

export function translateStatic(text: string, language: Locale): string {
  const key = text.trim();
  return language === 'es' && labels[key] ? text.replace(key, labels[key]) : text;
}
