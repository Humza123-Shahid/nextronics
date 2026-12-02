'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getRecentlyViewedIds } from '../lib/recentlyViewed';

interface Product {
    id: number;
    name: string;
    slug: string;
    brand_name: string | null;
    price: string;
    compare_at_price: string | null;
    image?: string | null;
    rating: string;
    rating_count: number;
    in_stock: boolean;
}

interface Props {
    excludeProductId?: number;
}

export default function RecentlyViewedCarousel({ excludeProductId }: Props) {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let ids = getRecentlyViewedIds();
        if (excludeProductId) {
            ids = ids.filter((id) => id !== excludeProductId);
        }

        if (ids.length === 0) {
            setLoading(false);
            return;
        }

        fetch(`http://127.0.0.1:8080/api/products/recently-viewed/?ids=${ids.join(',')}`)
            .then((res) => res.json())
            .then((data) => setProducts(data))
            .catch((err) => console.error(err))
            .finally(() => setLoading(false));
    }, [excludeProductId]);
    useEffect(() => {

        console.log("productfecth", products)
    }, [products]);
    const scroll = (direction: 'left' | 'right') => {
        if (!scrollRef.current) return;
        const scrollAmount = 300;
        scrollRef.current.scrollBy({
            left: direction === 'left' ? -scrollAmount : scrollAmount,
            behavior: 'smooth',
        });
    };

    if (loading || products.length === 0) return null;

    return (
        <section className="my-12">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Recently Viewed</h2>
                <div className="flex gap-2">
                    <button
                        onClick={() => scroll('left')}
                        aria-label="Scroll left"
                        className="p-2 border rounded-full hover:bg-gray-100 text-black"
                    >
                        ←
                    </button>
                    <button
                        onClick={() => scroll('right')}
                        aria-label="Scroll right"
                        className="p-2 border rounded-full hover:bg-gray-100 text-black"
                    >
                        →
                    </button>
                </div>
            </div>

            <div
                ref={scrollRef}
                className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory scrollbar-none pb-2"
            >
                {products.map((product) => (
                    <Link
                        key={product.id}
                        href={`/products/${product.id}`}
                        className="min-w-[200px] sm:min-w-[240px] snap-start border rounded-lg p-3 hover:shadow-md transition bg-white"
                    >
                        <img
                            src={product.image!}
                            alt={product.name}
                            className="w-full h-44 object-cover rounded-md mb-3"
                        />
                        <h3 className="text-sm font-medium text-gray-800 truncate">{product.name}</h3>
                        <p className="text-sm font-bold text-gray-900 mt-1">${product.price}</p>
                    </Link>
                ))}
            </div>
        </section>
    );
}
