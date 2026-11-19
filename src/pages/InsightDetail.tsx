import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest, isMissingContentError } from '../lib/api';
import { type Post, formatPostDate } from '../lib/posts';
import { useSiteContent } from '../context/SiteContentContext';
import { useLanguage } from '../context/LanguageContext';
import { localizedPost } from '../lib/content';
import { articleSeo } from '../lib/seo';
import { applySeo } from '../lib/apply-seo';

export default function InsightDetail() {
  const { slug } = useParams();
  return <Article key={slug} slug={slug || ''} />;
}

function Article({ slug }: { slug: string }) {
  const { language } = useLanguage();
  const initialPost = useSiteContent().posts?.find(post => post.slug === slug);
  const [post, setPost] = useState<Post | null>(initialPost ? localizedPost(initialPost, language) : null);
  const [loading, setLoading] = useState(!initialPost);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const path = '/insights/' + encodeURIComponent(slug);
    if (!initialPost) applySeo(path, { title: 'Journal Article | VITA Luxury Realty', description: 'Read the VITA Luxury Realty journal.' });
    apiRequest<Post>('/posts/' + encodeURIComponent(slug), { signal: controller.signal })
      .then(data => {
        if (!data || typeof data.title !== 'string') throw new Error('Invalid article');
        if (controller.signal.aborted) return;
        setPost(localizedPost(data, language));
        applySeo(path, articleSeo(data, language));
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setError(true);
        applySeo(path, { title: 'Article Unavailable | VITA Luxury Realty', description: 'This article is currently unavailable.', noindex: isMissingContentError(error) });
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [slug, attempt, language, initialPost]);
  return <main className="bg-[#0C1730] text-white pt-40 pb-24 min-h-screen">
    <div className="section-container max-w-4xl mx-auto">
      <Link to="/insights" className="text-[#B8892F] inline-block mb-8">&larr; {language === 'es' ? 'Volver a los artículos' : 'Back to journal'}</Link>
      {loading && <p role="status">{language === 'es' ? 'Cargando artículo…' : 'Loading article...'}</p>}
      {!loading && error && <div role="alert"><h1 className="display text-3xl">{language === 'es' ? 'Artículo no disponible' : 'Article unavailable'}</h1><p className="my-6">{language === 'es' ? 'No pudimos cargar este artículo. Intenta nuevamente.' : "This article may no longer be published, or we couldn't reach the journal."}</p><button className="luxury-btn-outline" onClick={() => { setLoading(true); setError(false); setAttempt(value => value + 1); }}>{language === 'es' ? 'INTENTAR DE NUEVO' : 'TRY AGAIN'}</button></div>}
      {!loading && !error && post && <article>
        <p className="eyebrow">{post.category} &middot; {formatPostDate(post.publishedAt, language)}</p>
        <h1 className="display text-3xl md:text-5xl my-6">{post.title}</h1>
        {post.featuredImage && <img src={post.featuredImage} alt={post.title} className="w-full max-h-[32rem] object-cover my-8" />}
        <div className="whitespace-pre-wrap text-white/80 leading-loose">{post.contentEn || post.excerptEn || 'Article content is not available yet.'}</div>
      </article>}
    </div>
  </main>;
}
