import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import PageHero from '../components/layout/PageHero';
import RuntimeSlot from '../components/RuntimeSlot';
import { isInitialDocumentPath, useSiteContent } from '../context/SiteContentContext';
import { apiRequest } from '../lib/api';
import { propertyFromApi, type ApiAgent, type ApiProperty, type SiteContent } from '../lib/content';
import type { Post } from '../lib/posts';
import { spanishPages } from '../lib/seo';
import hero from '../assets/hero.jpg';

const copy: Record<string, { heading: string; lead: string; paragraphs: string[] }> = {
  '/': { heading: 'Tu próximo hogar en Tampa Bay', lead: 'Asesoría inmobiliaria con atención personalizada.', paragraphs: ['En VITA Luxury Realty acompañamos a compradores y vendedores de propiedades en Tampa, Clearwater, St. Petersburg y las comunidades de Tampa Bay.', 'Conoce las propiedades disponibles, compara sus características y contacta a nuestro equipo para definir los siguientes pasos.'] },
  '/properties': { heading: 'Propiedades disponibles', lead: 'Encuentra una propiedad que se adapte a tu proyecto.', paragraphs: ['Consulta precios, imágenes, ubicación y características de las propiedades publicadas. La disponibilidad se actualiza desde nuestro catálogo.', 'Para conocer más detalles o coordinar una visita privada, abre la ficha de la propiedad y envíanos tu consulta.'] },
  '/buy': { heading: 'Compra tu hogar en Tampa Bay', lead: 'Te acompañamos desde la búsqueda hasta la negociación.', paragraphs: ['Comparte tus prioridades de ubicación, presupuesto y estilo de vida. Nuestro equipo te ayudará a comparar opciones y coordinar visitas.', 'Te orientamos durante la presentación de ofertas, la revisión de la propiedad y la coordinación de los pasos de la compra. Las condiciones de cada operación se revisan individualmente.'] },
  '/sell': { heading: 'Vende tu propiedad con VITA', lead: 'Una estrategia preparada para tu propiedad.', paragraphs: ['Analizamos la ubicación, las características y el contexto del mercado para conversar sobre la valoración y la preparación de tu propiedad.', 'Nuestro equipo coordina la presentación, la comercialización, las visitas y la negociación. Solicita una consulta para evaluar tu situación y tus objetivos.'] },
  '/about': { heading: 'Conoce VITA Luxury Realty', lead: 'Relaciones duraderas y conocimiento local.', paragraphs: ['Somos una inmobiliaria enfocada en acompañar a compradores y vendedores en Tampa Bay mediante atención personalizada, comunicación clara y conocimiento del mercado local.', 'Nuestro equipo combina experiencia inmobiliaria y estrategias de comercialización para ayudarte a tomar decisiones informadas. Trabajamos con clientes locales e internacionales.'] },
  '/agents': { heading: 'Nuestro equipo inmobiliario', lead: 'Conecta con un asesor de VITA Luxury Realty.', paragraphs: ['Conoce a los profesionales de nuestro equipo. Puedes contactarlos para conversar sobre tus planes de compra o venta en Tampa Bay.'] },
  '/insights': { heading: 'Guías y perspectivas inmobiliarias', lead: 'Información para conocer mejor el mercado.', paragraphs: ['Explora artículos sobre Tampa Bay, la compra de vivienda y la experiencia de vivir en Florida. Cada artículo incluye su fecha de publicación.'] },
  '/contact': { heading: 'Conversemos sobre tu próximo paso', lead: 'Solicita una consulta con nuestro equipo.', paragraphs: ['Cuéntanos si deseas comprar, vender, conocer una propiedad o solicitar orientación sobre una valoración. Utilizaremos tus datos de contacto para responder a tu consulta.'] },
  '/join-team': { heading: 'Únete al equipo de VITA', lead: 'Comparte tu experiencia y tus objetivos profesionales.', paragraphs: ['Buscamos profesionales que valoren el conocimiento local, la comunicación y el servicio al cliente. Comparte tu trayectoria para que nuestro equipo pueda revisar tu solicitud.'] },
};

function Inquiry({ application = false, interest = 'other' }: { application?: boolean; interest?: string }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus('sending'); setError('');
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest(application ? '/agent-applications' : '/contact', { method: 'POST', body: application ? form : JSON.stringify({ ...Object.fromEntries(form), interest }) });
      setStatus('sent');
    } catch (reason) { setStatus('idle'); setError(reason instanceof Error ? reason.message : 'No se pudo enviar tu consulta.'); }
  }
  if (status === 'sent') return <p role="status" className="text-lg text-[#f0dda6]">Recibimos tu {application ? 'solicitud' : 'consulta'}. Nuestro equipo se pondrá en contacto contigo.</p>;
  return <form onSubmit={submit} className="gold-glass-card p-6 sm:p-10 space-y-5 mt-10">
    <h2 className="display text-3xl">{application ? 'Solicitud profesional' : 'Envíanos tu consulta'}</h2>
    <div className="grid sm:grid-cols-2 gap-5">
      {[['name', 'Nombre completo', 'text'], ['email', 'Correo electrónico', 'email'], ['phone', 'Teléfono', 'tel'], ...(application ? [['license_number', 'Número de licencia', 'text'], ['brokerage', 'Inmobiliaria actual', 'text'], ['years_experience', 'Años de experiencia', 'number']] : [])].map(([name, label, type]) => <label key={name} className="block text-sm">{label}<input name={name} type={type} required={name === 'name' || name === 'email'} className="luxury-input mt-2" /></label>)}
    </div>
    <label className="block text-sm">Mensaje<textarea name="message" required rows={5} className="luxury-input mt-2" /></label>
    {application && <div className="grid sm:grid-cols-2 gap-5"><label>Foto profesional<input name="photo" type="file" accept="image/*" className="luxury-input mt-2" /></label><label>Currículum<input name="resume" type="file" accept=".pdf,.doc,.docx" className="luxury-input mt-2" /></label></div>}
    {error && <p role="alert" className="text-red-300">{error}</p>}
    <button disabled={status === 'sending'} className="luxury-btn-primary disabled:opacity-60">{status === 'sending' ? 'Enviando…' : application ? 'ENVIAR SOLICITUD' : 'ENVIAR CONSULTA'}</button>
  </form>;
}

export default function SpanishPage() {
  const { pathname } = useLocation();
  const [search] = useSearchParams();
  const initial = useSiteContent();
  const [content, setContent] = useState<SiteContent>(initial);
  const page = copy[pathname] || copy['/'];
  useEffect(() => {
    const controller = new AbortController();
    const endpoint = pathname === '/' ? '/properties?featured=1' : pathname === '/properties' ? '/properties' : pathname === '/agents' ? '/real-estate-agents' : pathname === '/insights' ? '/posts' : null;
    // Skip the request when the server already embedded this data for the current URL.
    const embedded = pathname === '/' ? initial.featuredProperties : pathname === '/properties' ? initial.properties : pathname === '/agents' ? initial.agents : pathname === '/insights' ? initial.posts : undefined;
    if (Array.isArray(embedded) && isInitialDocumentPath()) return;
    if (endpoint) apiRequest<unknown>(endpoint, { signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return;
      const data = Array.isArray(result) ? result : (result as { data: ApiAgent[] }).data;
      if (!Array.isArray(data)) return;
      setContent(current => ({ ...current, ...(pathname === '/agents' ? { agents: data as ApiAgent[] } : pathname === '/insights' ? { posts: data as Post[] } : pathname === '/' ? { featuredProperties: data as ApiProperty[] } : { properties: data as ApiProperty[] }) }));
    }).catch(() => {});
    return () => controller.abort();
  }, [pathname, initial]);
  const properties = pathname === '/' ? content.featuredProperties || [] : content.properties || [];
  const location = search.get('location');
  const visibleProperties = properties.filter(property => !location || property.location.toLowerCase().includes(location.toLowerCase()));
  return <main className="bg-[#0C1730] text-white">
    <PageHero eyebrow="VITA LUXURY REALTY · TAMPA BAY" rotatingWords={[page.heading]} description={spanishPages[pathname]?.description || page.lead} backgroundImage={hero} badgeText="ASESORÍA INMOBILIARIA" ctaText={pathname === '/contact' ? 'ENVIAR CONSULTA' : 'HABLAR CON UN ASESOR'} ctaLink={pathname === '/contact' ? '#consulta' : '/contact'} ctaSecondaryText="VER PROPIEDADES" ctaSecondaryLink="/properties" />
    <section className="luxury-section" data-aos="localized-content"><div className="section-container">
      <div className="max-w-3xl space-y-5 mb-10"><h2 className="display text-3xl sm:text-4xl">{page.lead}</h2>{page.paragraphs.map(paragraph => <p key={paragraph} className="text-white/75 leading-relaxed">{paragraph}</p>)}</div>
      {(pathname === '/' || pathname === '/properties') && <RuntimeSlot name={pathname === '/' ? 'featured' : 'properties'}><div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">{visibleProperties.map(raw => { const property = propertyFromApi(raw, 'es'); return <article key={property.id} className="gold-glass-card overflow-hidden"><Link to={'/properties/' + property.slug}><img src={property.thumb || property.img} alt={property.name} loading="lazy" decoding="async" className="aspect-[3/2] w-full object-cover" /><div className="p-6 space-y-3"><p className="text-xs text-[#f0dda6]">{property.neighborhood}</p><h3 className="display text-2xl">{property.name}</h3><p className="text-xl">{property.price}</p><p className="text-sm text-white/70">{property.beds} habitaciones · {property.baths} baños · {property.sqft} pies²</p><span className="text-[#f0dda6]">Ver propiedad →</span></div></Link></article>; })}</div>{!visibleProperties.length && <p role="status">No hay propiedades disponibles para esta selección.</p>}</RuntimeSlot>}
      {pathname === '/agents' && <RuntimeSlot name="agents"><div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{(content.agents || []).map(agent => <article key={agent.id} className="gold-glass-card p-5 space-y-3">{agent.photo_url && <img src={agent.photo_thumb_url || agent.photo_url} alt={agent.name} loading="lazy" decoding="async" width={480} height={640} className="w-full aspect-[3/4] object-cover" />}<h3 className="display text-2xl">{agent.name}</h3><p>Equipo inmobiliario de VITA</p>{agent.contact?.phone && <a href={'tel:' + agent.contact.phone.replace(/[^+0-9]/g, '')} className="luxury-btn-outline">LLAMAR</a>}{agent.contact?.email && <a className="block break-all text-sm text-[#f0dda6]" href={'mailto:' + agent.contact.email}>{agent.contact.email}</a>}</article>)}</div></RuntimeSlot>}
      {pathname === '/insights' && <RuntimeSlot name="posts"><div className="grid md:grid-cols-2 gap-8">{(content.posts || []).map(post => <article key={post.id} className="gold-glass-card overflow-hidden"><Link to={'/insights/' + post.slug}>{post.featuredImage && <img src={post.featuredImage} alt={post.titleEs || post.title} loading="lazy" className="w-full aspect-video object-cover" />}<div className="p-6 space-y-4"><h3 className="display text-2xl">{post.titleEs || post.title}</h3><p className="text-white/75">{post.excerptEs || post.excerptEn}</p><span className="text-[#f0dda6]">Leer artículo →</span></div></Link></article>)}</div></RuntimeSlot>}
      {['/contact', '/buy', '/sell', '/join-team'].includes(pathname) && <div id="consulta" className="max-w-3xl"><Inquiry application={pathname === '/join-team'} interest={pathname === '/buy' ? 'buy' : pathname === '/sell' ? 'sell' : 'other'} /></div>}
      {pathname === '/about' && <div className="flex flex-wrap gap-4"><Link to="/agents" className="luxury-btn-primary">CONOCE AL EQUIPO</Link><Link to="/contact" className="luxury-btn-outline">SOLICITA UNA CONSULTA</Link></div>}
    </div></section>
  </main>;
}
