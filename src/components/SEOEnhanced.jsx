import React from 'react';
import { Helmet } from 'react-helmet-async';

/**
 * Sets page title and meta description/keywords for SEO.
 * Use inside HelmetProvider (e.g. Layout already wraps with HelmetProvider).
 */
export default function SEOEnhanced({ title, description, keywords }) {
  return (
    <Helmet>
      {title && <title>{title}</title>}
      {description && <meta name="description" content={description} />}
      {keywords && <meta name="keywords" content={keywords} />}
    </Helmet>
  );
}
