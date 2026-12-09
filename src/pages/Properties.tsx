import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bed, Bath, MapPin, Maximize2, Search, SlidersHorizontal, LoaderCircle } from 'lucide-react';
import PageHero from '../components/layout/PageHero';
import RuntimeSlot from '../components/RuntimeSlot';
import { useSiteContent, isInitialDocumentPath } from '../context/SiteContentContext';
import { propertyFromApi, type ApiProperty } from '../lib/content';
import { apiRequest } from '../lib/api';
import { handleImageError } from '../lib/media';
import { slugify, type Property } from '../data/properties';

type SortOrder = 'featured' | 'price-desc' | 'price-asc';

export default function Properties() {
  const initialContent = useSiteContent();
  const [searchParams] = useSearchParams();
  const [selectedCity, setSelectedCity] = useState(searchParams.get('location') || 'All');
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || 'All');
  const [sortBy, setSortBy] = useState<SortOrder>('featured');
  const [query, setQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [isLoading, setIsLoading] = useState(!Array.isArray(initialContent.properties));
  const [loadError, setLoadError] = useState(false);
  const [properties, setProperties] = useState<Property[]>(() => (initialContent.properties || []).map(property => propertyFromApi(property)));

  useEffect(() => {
    if (reloadKey === 0 && Array.isArray(initialContent.properties) && isInitialDocumentPath()) return;
    const controller = new AbortController();
    apiRequest<ApiProperty[]>('/properties', { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(response)) throw new Error('Unexpected properties payload');
        setProperties(response.map(property => propertyFromApi(property)));
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey, initialContent.properties]);

  const locations = useMemo(() => [...new Set(properties.map(property => property.city).filter(Boolean))].sort(), [properties]);
  const types = useMemo(() => [...new Set(properties.map(property => property.type).filter(Boolean))].sort(), [properties]);

  const filteredProperties = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return properties
      .filter(property => selectedCity === 'All' || property.city.toLowerCase().includes(selectedCity.toLowerCase()))
      .filter(property => selectedType === 'All' || property.type === selectedType)
      .filter(property => !normalizedQuery || `${property.name} ${property.city} ${property.neighborhood} ${property.type}`.toLowerCase().includes(normalizedQuery))
      .sort((a, b) => {
        if (sortBy === 'price-desc') return b.priceNum - a.priceNum;
        if (sortBy === 'price-asc') return a.priceNum - b.priceNum;
        return 0;
      });
  }, [properties, query, selectedCity, selectedType, sortBy]);

  const clearFilters = () => {
    setSelectedCity('All');
    setSelectedType('All');
    setQuery('');
  };

  return (
    <main className="bg-[#0C1730] text-white">
      <PageHero
        eyebrow="TAMPA BAY LUXURY LISTINGS"
        titlePrefix="FIND YOUR"
        rotatingWords={['Waterfront Home', 'South Tampa Estate', 'Clearwater Residence', 'St. Petersburg Property']}
        titleSuffix="IN TAMPA BAY"
        description="Browse luxury homes, waterfront estates, and private residences for sale in Tampa, Clearwater, St. Petersburg, and surrounding Tampa Bay communities."
        backgroundImage="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85"
        badgeText="VERIFIED PRIVATE ASSETS"
        statCard={{ label: 'TOTAL ACTIVE VALUATION', value: '$114.9M+', sub: 'Tampa Bay Listings' }}
        ctaText="REQUEST PRIVATE VIEWING"
        ctaLink="/contact"
        ctaSecondaryText="VIEW OFF-MARKET ASSETS"
        ctaSecondaryLink="/buy"
        coordinates="FIND YOUR PLACE IN THE EXTRAORDINARY"
      />

      <section aria-label="Property filters" className="relative z-20 -mt-8 mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="gold-glass-card grid gap-4 rounded-sm p-4 sm:p-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <label className="relative block">
            <span className="sr-only">Search properties</span>
            <Search aria-hidden="true" size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#B8892F]" />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search by address, area, or property name"
              className="luxury-input min-h-12 w-full !pl-11"
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label>
              <span className="sr-only">Location</span>
              <select value={selectedCity} onChange={event => setSelectedCity(event.target.value)} className="luxury-input min-h-12 w-full cursor-pointer">
                <option value="All">All locations</option>
                {locations.map(location => <option key={location} value={location}>{location}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Property type</span>
              <select value={selectedType} onChange={event => setSelectedType(event.target.value)} className="luxury-input min-h-12 w-full cursor-pointer">
                <option value="All">All property types</option>
                {types.map(type => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Sort properties</span>
              <select value={sortBy} onChange={event => setSortBy(event.target.value as SortOrder)} className="luxury-input min-h-12 w-full cursor-pointer">
                <option value="featured">Featured first</option>
                <option value="price-desc">Price: high to low</option>
                <option value="price-asc">Price: low to high</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      <section className="luxury-section">
        <div className="section-container">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <p className="flex items-center gap-2 text-sm text-white/65" aria-live="polite">
              <SlidersHorizontal size={15} className="text-[#B8892F]" />
              <span><strong className="text-[#f0dda6]">{filteredProperties.length}</strong> residences</span>
            </p>
            {(selectedCity !== 'All' || selectedType !== 'All' || query) && (
              <button type="button" onClick={clearFilters} className="min-h-11 px-2 text-sm font-semibold text-[#f0dda6] underline underline-offset-4">
                Clear filters
              </button>
            )}
          </div>

          <RuntimeSlot name="properties">
            {isLoading && properties.length === 0 && (
              <div role="status" className="flex min-h-56 items-center justify-center gap-3 text-white/70">
                <LoaderCircle aria-hidden="true" size={22} className="animate-spin motion-reduce:animate-none text-[#B8892F]" />
                <span>Loading properties...</span>
              </div>
            )}

            {loadError && (
              <div role="alert" className="mb-6 flex flex-col items-start justify-between gap-4 rounded-sm border border-[#B8892F]/35 bg-[#132C52]/70 p-5 sm:flex-row sm:items-center">
                <p className="text-sm text-white/80">
                  {properties.length ? 'Showing the latest available listings. We could not refresh them right now.' : 'We could not load properties. Check your connection and try again.'}
                </p>
                <button type="button" onClick={() => { setLoadError(false); setIsLoading(true); setReloadKey(key => key + 1); }} className="luxury-btn-outline min-h-11 !px-5">
                  TRY AGAIN
                </button>
              </div>
            )}

            {filteredProperties.length > 0 && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProperties.map((property, index) => (
                  <motion.article
                    key={property.id}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.2) }}
                    className="gold-glass-card group overflow-hidden rounded-sm"
                  >
                    <Link to={`/properties/${property.slug || slugify(property.name)}`} className="block">
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#0F2244]">
                        <img
                          src={property.thumb || property.img}
                          alt={property.name}
                          loading="lazy"
                          decoding="async"
                          onError={handleImageError}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <span className="absolute left-4 top-4 gold-badge text-[9px]">{property.type || property.tag}</span>
                      </div>
                      <div className="space-y-4 p-5 sm:p-6">
                        <p className="flex items-center gap-1.5 text-xs tracking-wide text-white/65">
                          <MapPin aria-hidden="true" size={14} className="shrink-0 text-[#B8892F]" />
                          <span>{property.neighborhood || property.city}{property.neighborhood && property.city ? `, ${property.city}` : ''}</span>
                        </p>
                        <h2 className="display text-2xl font-normal leading-tight text-white group-hover:text-[#f0dda6]">{property.name}</h2>
                        <div className="grid grid-cols-3 border-y border-[#B8892F]/20 py-3 text-center text-xs text-white/75">
                          <span className="flex items-center justify-center gap-1"><Bed aria-hidden="true" size={14} className="text-[#B8892F]" />{property.beds}</span>
                          <span className="flex items-center justify-center gap-1 border-x border-white/10"><Bath aria-hidden="true" size={14} className="text-[#B8892F]" />{property.baths}</span>
                          <span className="flex items-center justify-center gap-1"><Maximize2 aria-hidden="true" size={14} className="text-[#B8892F]" />{property.sqft}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <strong className="display text-2xl font-normal text-[#f0dda6]">{property.price}</strong>
                          <span className="text-xs font-semibold tracking-wider text-white/70">VIEW DETAILS&nbsp; →</span>
                        </div>
                      </div>
                    </Link>
                  </motion.article>
                ))}
              </div>
            )}

            {!isLoading && !loadError && filteredProperties.length === 0 && (
              <div role="status" className="rounded-sm border border-white/10 bg-[#132C52]/45 px-5 py-14 text-center">
                <h2 className="display text-2xl text-white">No residences match your search</h2>
                <p className="mt-2 text-sm text-white/65">Try another location, property type, or keyword.</p>
                <button type="button" onClick={clearFilters} className="luxury-btn-primary mt-6 min-h-11">
                  CLEAR SEARCH
                </button>
              </div>
            )}
          </RuntimeSlot>
        </div>
      </section>
    </main>
  );
}
