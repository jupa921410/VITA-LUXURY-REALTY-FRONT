import type { Property } from '../data/properties';
import type { Language } from '../context/LanguageContext';
import type { Post } from './posts';
import { resolvePropertyImageUrl } from './media';

export interface PropertyMedia {
  id?: number;
  type: string;
  src?: string;
  thumbnail?: string;
  alt?: string | null;
  embedCode?: string;
}

export interface ApiProperty {
  id: number;
  slug: string;
  title: string;
  titleEs?: string | null;
  price: string | number;
  location: string;
  type: string;
  status?: string;
  featured?: boolean;
  beds: number;
  baths: number;
  sqft: number;
  image: string | null;
  // Small JPEG of the main image (backend >= thumbnails patch); cards use it when present.
  imageThumb?: string | null;
  gallery: PropertyMedia[];
  descriptionEn: string | null;
  descriptionEs?: string | null;
  featuresEn: string[];
  featuresEs?: string[];
  updatedAt?: string | null;
}

export interface ApiAgent {
  id: number;
  name: string;
  title: string | null;
  bio: string | null;
  photo_url: string | null;
  photo_thumb_url?: string | null;
  contact?: { email: string | null; phone: string | null; whatsapp: string | null } | null;
}

export interface TestimonialMedia {
  id: number;
  type: string;
  src: string;
  poster: string | null;
  alt: string | null;
  captionEs: string | null;
  captionEn: string | null;
}

export interface SiteContent {
  runtimeTemplate?: boolean;
  properties?: ApiProperty[];
  featuredProperties?: ApiProperty[];
  posts?: Post[];
  agents?: ApiAgent[];
  testimonials?: TestimonialMedia[];
}

export function propertyFromApi(remote: ApiProperty, language: Language = 'en'): Property {
  const gallery = remote.gallery || [];
  const location = (remote.location || '').split(',').map(part => part.trim()).filter(Boolean);
  const stateIndex = location.findIndex(part => /^(?:FL|Florida)\b/i.test(part));
  const city = (stateIndex > 0 ? location[stateIndex - 1] : location.length > 1 ? location[location.length - 1] : location[0]) || '';
  return {
    id: String(remote.id), slug: remote.slug,
    name: language === 'es' ? remote.titleEs || remote.title : remote.title,
    city, neighborhood: location[0] === city ? '' : location[0] || '',
    priceNum: Number(remote.price), price: `$${Number(remote.price).toLocaleString('en-US')}`,
    type: remote.type, beds: remote.beds, baths: remote.baths,
    sqft: Number(remote.sqft).toLocaleString('en-US'),
    img: resolvePropertyImageUrl(remote.image || gallery.find(media => media.src && media.type === 'image')?.src),
    thumb: remote.imageThumb ? resolvePropertyImageUrl(remote.imageThumb) : undefined,
    gallery: gallery.filter(media => media.src && media.type !== 'iframe360').map(media => resolvePropertyImageUrl(media.src)),
    description: (language === 'es' ? remote.descriptionEs : remote.descriptionEn) || remote.descriptionEn || '',
    amenities: (language === 'es' ? remote.featuresEs : remote.featuresEn) || remote.featuresEn || [],
    tag: (remote.type || '').toUpperCase(),
    has360: gallery.some(media => ['image360', 'photo360', 'iframe360'].includes(media.type)),
  };
}

export function localizedPost(post: Post, language: Language): Post {
  return language === 'es' ? { ...post, title: post.titleEs || post.title,
    excerptEn: post.excerptEs || post.excerptEn,
    contentEn: post.contentEs || post.contentEn,
    metaDescriptionEn: post.metaDescriptionEs || post.metaDescriptionEn,
  } : post;
}
