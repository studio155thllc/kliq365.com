import React from 'react';
import { Helmet } from 'react-helmet-async';
import { truncateMetaDescription } from '@/utils/seoMeta';

/**
 * Sets page title and meta description/keywords for SEO.
 * Descriptions are capped at 155 characters by default (see `src/utils/seoMeta.js`).
 * Use inside HelmetProvider (e.g. Layout already wraps with HelmetProvider).
 */
export default function SEOEnhanced({ title, description, keywords }) {
  const safeDescription = description ? truncateMetaDescription(description) : undefined;
  const canonicalUrl =
    typeof window !== 'undefined' ? `https://kliq365.com${window.location.pathname}` : 'https://kliq365.com/';
  const previewImage = 'https://kliq365.com/kliq365_logo.png';

  return (
    <Helmet prioritizeSeoTags>
      {title && <title>{title}</title>}
      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalUrl} />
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
      <link rel="canonical" href={canonicalUrl} />
      {keywords && <meta name="keywords" content={keywords} />}
    </Helmet>
  );
}
