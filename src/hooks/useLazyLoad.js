/**
 * useLazyLoad - Intersection Observer for lazy loading
 * Phase 2: Performance - reduces initial load, improves LCP
 */
import { useState, useEffect, useRef } from 'react';

const defaultOpts = { rootMargin: '100px', threshold: 0.01 };

export function useLazyLoad(options = {}) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);
  const opts = { ...defaultOpts, ...options };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      opts
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [opts.rootMargin, opts.threshold]);

  return [ref, isVisible];
}
