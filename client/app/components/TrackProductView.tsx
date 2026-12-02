'use client';

import { useEffect } from 'react';
import { addRecentlyViewedId } from '../lib/recentlyViewed';

export default function TrackProductView({ productId }: { productId: number }) {
    useEffect(() => {
        addRecentlyViewedId(productId);
    }, [productId]);

    return null;
}
