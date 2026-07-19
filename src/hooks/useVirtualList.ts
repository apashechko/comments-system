import { useState, useRef, useMemo, useCallback } from 'react';

interface UseVirtualListOptions {
  itemIds: string[];
  estimatedItemHeight: number;
  containerHeight: number;
  overscan?: number;
}

interface VirtualItem {
  id: string;
  index: number;
  offsetTop: number;
}

/**
 * Windowing with *measured* (not fixed) row heights.
 *
 * Offsets are a running prefix sum over per-row heights, recomputed
 * whenever a measured height changes.
 */
export function useVirtualList({
  itemIds,
  estimatedItemHeight,
  containerHeight,
  overscan = 3,
}: UseVirtualListOptions) {
  const [scrollTop, setScrollTop] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const observers = useRef<Map<string, ResizeObserver>>(new Map());

  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  // Attach as ref={measureRef(item.id)} on each rendered row's wrapper.
  const measureRef = useCallback(
    (id: string) => (node: HTMLDivElement | null) => {
      const existing = observers.current.get(id);
      if (existing) {
        existing.disconnect();
        observers.current.delete(id);
      }
      if (!node) return;

      const observer = new ResizeObserver((entries) => {
        const measured = Math.round(entries[0].contentRect.height);
        setHeights((prev) => {
          if (prev[id] === measured) return prev; // avoid needless re-renders
          return { ...prev, [id]: measured };
        });
      });
      observer.observe(node);
      observers.current.set(id, observer);
    },
    []
  );

  // Prefix-sum offsets over all items, using measured height where we
  // have it and the estimate otherwise.
  const { offsets, totalHeight } = useMemo(() => {
    const offsets: number[] = new Array(itemIds.length);
    let running = 0;
    for (let i = 0; i < itemIds.length; i++) {
      offsets[i] = running;
      running += heights[itemIds[i]] ?? estimatedItemHeight;
    }
    return { offsets, totalHeight: running };
  }, [itemIds, heights, estimatedItemHeight]);

  const virtualItems = useMemo(() => {
    if (itemIds.length === 0) return [] as VirtualItem[];

    // Binary search for the first offset >= scrollTop, then walk back by overscan.
    let low = 0;
    let high = offsets.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (offsets[mid] < scrollTop) low = mid + 1;
      else high = mid;
    }
    const startIndex = Math.max(0, low - overscan);

    const items: VirtualItem[] = [];
    let i = startIndex;
    const viewportBottom = scrollTop + containerHeight;
    while (i < itemIds.length && offsets[i] < viewportBottom + estimatedItemHeight * overscan) {
      items.push({ id: itemIds[i], index: i, offsetTop: offsets[i] });
      i++;
    }
    return items;
  }, [itemIds, offsets, scrollTop, containerHeight, estimatedItemHeight, overscan]);

  return { containerRef, onScroll, virtualItems, totalHeight, measureRef };
}
