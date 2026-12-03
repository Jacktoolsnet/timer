/** Only AdSense's delivery signal decides whether an eligible unit is empty.
 * Optimized unfilled units may contain Google's replacement content. */
export type AdState = 'pending' | 'filled' | 'empty' | 'optimized';

export function adState(status: string | null): AdState {
  if (status === 'filled') return 'filled';
  if (status === 'unfilled') return 'empty';
  if (status === 'unfill-optimized') return 'optimized';
  return 'pending';
}

/** Observes delivery only: never requests, refreshes or times out an ad. */
export function observeAdStatus(slot: HTMLElement, update: (state: AdState) => void): () => void {
  const sync = () => update(adState(slot.getAttribute('data-ad-status')));
  const observer = new MutationObserver(sync);
  observer.observe(slot, { attributes: true, attributeFilter: ['data-ad-status'] });
  sync();
  return () => observer.disconnect();
}
