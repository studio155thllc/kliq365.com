import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Windowed feed: only mounts a sliding window of posts + overscan.
 * Uses content-visibility for offscreen browser paint savings.
 */
const DEFAULT_WINDOW = 12;
const OVERSCAN = 4;
const ESTIMATED_ITEM_PX = 420;

export default function VirtualizedFeed({
  items = [],
  renderItem,
  className = '',
  estimatedItemHeight = ESTIMATED_ITEM_PX,
  windowSize = DEFAULT_WINDOW,
  onEndReached,
  endReachedThreshold = 600,
  hasMore = false,
  loadingMore = false,
}) {
  const containerRef = useRef(null);
  const [range, setRange] = useState({ start: 0, end: Math.min(items.length, windowSize + OVERSCAN) });

  useEffect(() => {
    setRange({ start: 0, end: Math.min(items.length, windowSize + OVERSCAN) });
  }, [items.length, windowSize]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let ticking = false;
    const update = () => {
      ticking = false;
      const scrollParent = getScrollParent(el);
      const viewportTop = scrollParent === window
        ? window.scrollY || document.documentElement.scrollTop
        : scrollParent.scrollTop;
      const viewportH = scrollParent === window
        ? window.innerHeight
        : scrollParent.clientHeight;
      const containerTop = el.getBoundingClientRect().top +
        (scrollParent === window
          ? (window.scrollY || document.documentElement.scrollTop)
          : scrollParent.scrollTop);

      const relativeTop = Math.max(0, viewportTop - containerTop);
      const start = Math.max(0, Math.floor(relativeTop / estimatedItemHeight) - OVERSCAN);
      const visible = Math.ceil(viewportH / estimatedItemHeight) + OVERSCAN * 2;
      const end = Math.min(items.length, Math.max(start + visible, start + windowSize));
      setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));

      const scrollBottom = viewportTop + viewportH;
      const docBottom = scrollParent === window
        ? document.documentElement.scrollHeight
        : scrollParent.scrollHeight;
      if (hasMore && !loadingMore && typeof onEndReached === 'function') {
        if (docBottom - scrollBottom < endReachedThreshold) {
          onEndReached();
        }
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    const scrollParent = getScrollParent(el);
    scrollParent.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
    return () => {
      scrollParent.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [
    items.length,
    estimatedItemHeight,
    windowSize,
    hasMore,
    loadingMore,
    onEndReached,
    endReachedThreshold,
  ]);

  const slice = useMemo(
    () => items.slice(range.start, range.end),
    [items, range.start, range.end]
  );

  const topSpacer = range.start * estimatedItemHeight;
  const bottomSpacer = Math.max(0, (items.length - range.end) * estimatedItemHeight);

  return (
    <div ref={containerRef} className={className}>
      {topSpacer > 0 ? <div style={{ height: topSpacer }} aria-hidden="true" /> : null}
      {slice.map((item, i) => {
        const index = range.start + i;
        return (
          <div
            key={item?.id ?? index}
            className="kliq-feed-item"
            style={{
              contentVisibility: 'auto',
              containIntrinsicSize: `auto ${estimatedItemHeight}px`,
            }}
          >
            {renderItem(item, index)}
          </div>
        );
      })}
      {bottomSpacer > 0 ? <div style={{ height: bottomSpacer }} aria-hidden="true" /> : null}
    </div>
  );
}

function getScrollParent(node) {
  let el = node?.parentElement;
  while (el) {
    const style = window.getComputedStyle(el);
    const oy = style.overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight) {
      return el;
    }
    el = el.parentElement;
  }
  return window;
}
