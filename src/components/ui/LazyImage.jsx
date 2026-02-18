/**
 * LazyImage - Lazy-loaded image with placeholder
 * Phase 2: Performance optimization
 */
import { useLazyLoad } from '@/hooks/useLazyLoad';
import { BLUR_PLACEHOLDER } from '@/lib/cdnUtils';

export function LazyImage({
  src,
  alt = '',
  className = '',
  placeholder = BLUR_PLACEHOLDER,
  ...props
}) {
  const [ref, isVisible] = useLazyLoad();

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      {isVisible ? (
        <img src={src} alt={alt} loading="lazy" className="w-full h-full object-cover" {...props} />
      ) : (
        <div
          className="w-full bg-gray-200 dark:bg-white/10 animate-pulse"
          style={{
            minHeight: props.height || 200,
            aspectRatio: props.aspectRatio || 'auto',
          }}
        />
      )}
    </div>
  );
}
