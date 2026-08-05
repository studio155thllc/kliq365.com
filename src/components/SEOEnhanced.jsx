import React from 'react';
import { Helmet } from 'react-helmet-async';
import { truncateMetaDescription } from '@/utils/seoMeta';
import { getCanonicalUrl, isIndexablePath } from '@/utils/seoCanonical';
import { getOrganizationSchema } from '@/constants/officialBrand';

/**
 * Sets page title and meta description/keywords for SEO.
 * Descriptions are capped at 155 characters by default (see `src/utils/seoMeta.js`).
 * Use inside HelmetProvider (e.g. Layout already wraps with HelmetProvider).
 */
export default function SEOEnhanced({ title, description, keywords, schemaObjects = [], breadcrumbItems = [] }) {
  const safeDescription = description ? truncateMetaDescription(description) : undefined;
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const canonicalUrl =
    typeof window !== 'undefined' ? getCanonicalUrl(path) : 'https://kliq365.com/';
  const indexable = isIndexablePath(path);
  const robots = indexable
    ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    : 'noindex, nofollow, noarchive';
  const previewImage = 'https://kliq365.com/kliq365_logo.png';

  return (
    <Helmet prioritizeSeoTags>
      {title && <title>{title}</title>}
      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalUrl} />
      <link rel="canonical" href={canonicalUrl} />
      <meta name="robots" content={robots} />
      <meta name="googlebot" content={robots} />
      {title && <meta property="og:title" content={title} />}
      {title && <meta name="twitter:title" content={title} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      {safeDescription && <meta name="description" content={safeDescription} />}
      {safeDescription && <meta property="og:description" content={safeDescription} />}
      {safeDescription && <meta name="twitter:description" content={safeDescription} />}
      <meta property="og:image" content={previewImage} />
      <meta property="og:image:width" content="512" />
      <meta property="og:image:height" content="512" />
      <meta property="og:site_name" content="KLIQ365" />
      <meta name="twitter:image" content={previewImage} />
      <meta name="twitter:site" content="@kliq365" />
      {keywords && <meta name="keywords" content={keywords} />}
      {/* Always emit Organization pointing at official domain (anti-impersonation signal). */}
      <script type="application/ld+json">{JSON.stringify(getOrganizationSchema())}</script>
      {breadcrumbItems.length > 0 && (
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: breadcrumbItems.map((item, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: item.name,
              item: `https://kliq365.com${item.path}`,
            })),
          })}
        </script>
      )}
      {schemaObjects.map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
