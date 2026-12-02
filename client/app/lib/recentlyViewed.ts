const STORAGE_KEY = 'recently_viewed_ids';
const MAX_ITEMS = 10;

export function getRecentlyViewedIds(): number[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

export function addRecentlyViewedId(productId: number): void {
    if (typeof window === 'undefined') return;
    try {
        const current = getRecentlyViewedIds();
        // Remove duplicate if it exists, then prepend the new ID
        const updated = [productId, ...current.filter((id) => id !== productId)].slice(0, MAX_ITEMS);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
        console.error('Failed to update recently viewed products:', error);
    }
}
