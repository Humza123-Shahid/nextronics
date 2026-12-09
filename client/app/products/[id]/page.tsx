"use client";
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { notFound } from 'next/navigation';
import { getAuthCookie } from "@/app/actions/auth";
import Image from 'next/image';
import Link from 'next/link';
import ProductHeader from "./ProductHeader";
import Footer from "../../components/Footer";
import { Metadata } from 'next';
import CommonHeader from "../../components/CommonHeader";
import TrackProductView from '../../components/TrackProductView';
import RecentlyViewedCarousel from '../../components/RecentlyViewedCarousel';
import { Star, ShoppingBag, CheckCircle, XCircle, Truck, ShieldCheck, ArrowRight, Bell, Flame, Minus, Plus } from 'lucide-react';
// import { Product } from "@/admin/types";
import { type ProductVariant, type Product, type Category, type Brand } from "../../components/data";
import { type Cart } from "../../types/cart"; // Adjust import path to match your Cart type
import CartDrawer from "../../components/CartDrawer";
import FrequentlyBoughtTogether from '../../components/FrequentlyBoughtTogether';


// Fetch single product data from Django API
// async function getProduct(id: number): Promise<Product | null> {
//   try {
//     const res = await fetch(`http://127.0.0.1:8080/api/products/${id}/`, {
//       next: { revalidate: 60 }, // Revalidate dynamic cache every 60 seconds
//     });

//     if (!res.ok) return null;
//     return await res.json();
//   } catch (error) {
//     return null;
//   }
// }
// async function getCategory(catId?: number): Promise<Category | null> {
//   try {
//     const res = await fetch(`http://127.0.0.1:8080/api/categories/${catId}/`, {
//       next: { revalidate: 60 }, // Revalidate dynamic cache every 60 seconds
//     });

//     if (!res.ok) return null;
//     return await res.json();
//   } catch (error) {
//     return null;
//   }
// }
// async function getBrand(brandId?: number): Promise<Brand | null> {
//   try {
//     const res = await fetch(`http://127.0.0.1:8080/api/brands/${brandId}/`, {
//       next: { revalidate: 60 }, // Revalidate dynamic cache every 60 seconds
//     });

//     if (!res.ok) return null;
//     return await res.json();
//   } catch (error) {
//     return null;
//   }
// }
// // Generate SEO Metadata dynamically using Django attributes
// export async function generateMetadata({ params }: { params: { id: number } }): Promise<Metadata> {
//   const product = await getProduct(params.id);
//   if (!product) return {};

//   return {
//     title: product.meta_title || product.name,
//     description: product.meta_description || product.short_description || product.description,
//   };
// }
async function getProductAndBundle(id: string) {
  const [productRes, bundleRes] = await Promise.all([
    fetch(`http://127.0.0.1:8080/api/products/${id}/`, { cache: 'no-store' }),
    fetch(`http://127.0.0.1:8080/api/products/${id}/bundles/`, { cache: 'no-store' }),
  ]);

  if (!productRes.ok) {
    throw new Error('Failed to fetch product');
  }

  const productNew = await productRes.json();
  let bundle = null;

  if (bundleRes.ok && bundleRes.status !== 204) {
    const bundleText = await bundleRes.text();
    if (bundleText.trim()) {
      bundle = JSON.parse(bundleText);
    }
  }
  console.log(bundleRes)
  //const bundle = bundleRes.ok ? await bundleRes.json() : null;

  return { productNew, bundle };
}
// export default async function ProductDetailPage({ params }: { params: { id: string } }) {
export default function ProductDetailPage() {

  ////const product = await getProduct(params.id);
  // const productId = localStorage.getItem("productID");
  // const product = await getProduct(Number(productId));
  // const category = await getCategory(Number(product?.category));
  // const brand = await getBrand(Number(product?.brand));
  // if (!product) {
  //   console.log(product)
  //   return;
  //   //notFound();
  //   //console.log(product)
  // }
  const router = useRouter();
  const params = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [productNew, setProductNew] = useState<any>(null);
  const [bundle, setBundle] = useState<any>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [brand, setBrand] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(true);
  const productId = params?.id;

  // 1. Add the quantity state
  const [quantity, setQuantity] = useState<number>(1);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cart, setCart] = useState<Cart | null>(null)


  const [notifyEmail, setNotifyEmail] = useState<string>("");
  const [notifyStatus, setNotifyStatus] = useState<"idle" | "loading" | "subscribed" | "error">("idle");
  const [notifyError, setNotifyError] = useState<string>("");
  // const { productNew, bundle } = await getProductAndBundle(productId!.toString());

  // const selectedVariant = productNew.variants[0];
  // const primaryPrice = Number(selectedVariant.price_override ?? productNew.price);


  useEffect(() => {
    if (!productId) return;

    getProductAndBundle(productId.toString())
      .then(({ productNew: fetchedProduct, bundle: fetchedBundle }) => {
        setProductNew(fetchedProduct);
        setBundle(fetchedBundle);
      })
      .catch((err) => {
        console.error("Failed to load product and bundle:", err);
      });
  }, [productId]);
  const fetchCart = async () => {
    try {
      const token = await getAuthCookie();
      const guestSessionKey = localStorage.getItem("guest_session_key");
      const headers: Record<string, string> = { "Content-Type": "application/json" };

      if (token && token !== "null" && token !== "undefined" && token.trim() !== "") {
        headers["Authorization"] = `Bearer ${token}`;
      } else if (guestSessionKey && guestSessionKey !== "null" && guestSessionKey !== "undefined") {
        headers["X-Guest-Session-Key"] = guestSessionKey;
      }

      const res = await fetch('http://127.0.0.1:8080/api/carts/', {
        method: 'GET',
        // headers: {
        //     'Authorization': `Bearer ${token}`,
        //     'Content-Type': 'application/json'
        // }
        headers: headers,
      });
      if (res.ok) {
        const data = await res.json();
        setCart(Array.isArray(data) ? data[0] : data);
      }
    } catch (err) {
      console.error("Failed to fetch cart:", err);
    }
  };

  useEffect(() => {
    fetchCart();
    window.addEventListener("cartUpdated", fetchCart);
    return () => window.removeEventListener("cartUpdated", fetchCart);
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        //const productId = localStorage.getItem("productID");
        if (!productId) {
          router.push('/'); // Redirect home if no ID in storage
          return;
        }

        // 1. Fetch Product
        const prodRes = await fetch(`http://127.0.0.1:8080/api/products/${productId}/`);
        if (!prodRes.ok) {
          setLoading(false);
          return;
        }
        const prodData: Product = await prodRes.json();
        setProduct(prodData);

        // 2. Fetch Category & Brand in parallel if IDs exist
        const fetches = [];
        if (prodData.category) {
          fetches.push(
            fetch(`http://127.0.0.1:8080/api/categories/${prodData.category}/`)
              .then(res => res.ok ? res.json() : null)
              .then(data => setCategory(data))
          );
        }
        if (prodData.brand) {
          fetches.push(
            fetch(`http://127.0.0.1:8080/api/brands/${prodData.brand}/`)
              .then(res => res.ok ? res.json() : null)
              .then(data => setBrand(data))
          );
        }
        await Promise.all(fetches);
      } catch (error) {
        console.error("Failed to load product details", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [router]);
  useEffect(() => {
    console.log(product)
  }, [product]);
  if (loading) {
    return <div className="text-center py-20 text-gray-500">Loading product details...</div>;
  }

  if (!product) {
    return <div className="text-center py-20 text-red-500">Product not found.</div>;
  }
  const price = Number(product.price);
  const compareAt = product.compare_at_price ? Number(product.compare_at_price) : null;
  const isInStock = product.stock_quantity! > 0;


  // 2. Add handlers for changing quantity
  const handleIncrement = () => {
    if (product.stock_quantity && quantity < product.stock_quantity) {
      setQuantity(prev => prev + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity(prev => prev - 1);
    }
  };
  const triggerCartUpdate = () => {
    window.dispatchEvent(new Event("cartUpdated"));
  };
  const handleAddToCart = async (productVariantId: number, quantity: number = 1) => {
    try {
      const sessionKey = localStorage.getItem('guest_session_key') || '';
      const token = await getAuthCookie();
      let response;
      if (!token) {
        response = await fetch('http://127.0.0.1:8080/api/cart/add/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            product_variant_id: productVariantId,
            quantity: quantity,
            session_key: sessionKey,
          }),
        });
      }
      else {
        response = await fetch('http://127.0.0.1:8080/api/cart/add/', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            product_variant_id: productVariantId,
            quantity: quantity,
            session_key: sessionKey,
          }),
        });
      }


      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add item to cart');
      }

      // Save session key for guest users if returned by backend
      if (data.session_key && !sessionKey) {
        localStorage.setItem('cart_session_key', data.session_key);
      }

      console.log('Cart updated successfully:', data);
      //alert('Item added to cart successfully!');
      await fetchCart();
      triggerCartUpdate();
      setIsCartOpen(true);
      //triggerCartUpdate();
    } catch (error: any) {
      console.error('Error adding to cart:', error.message);
      alert(error.message || 'Something went wrong');
    }
  }
  // Add this handler alongside handleAddToCart
  const handleNotifySubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail.trim() || !product) return;

    setNotifyStatus("loading");
    setNotifyError("");

    try {
      // Matches your existing API URL structure (using product.id or product.slug depending on your Django URLconf)
      const res = await fetch(`http://127.0.0.1:8080/api/products/${product.id}/notify/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: notifyEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to subscribe for alerts.");
      }

      setNotifyStatus("subscribed");
      setNotifyEmail("");
    } catch (err: any) {
      setNotifyStatus("error");
      setNotifyError(err.message || "Something went wrong. Please try again.");
    }
  };

  // Update your stock flags (around line 213 in your file)
  const stockQty = product.stock_quantity ?? 0;
  const lowStockThreshold = (product as any).low_stock_threshold ?? 5;
  //const isInStock = stockQty > 0;
  const isLowStock = stockQty > 0 && stockQty <= lowStockThreshold;

  return (
    <>

      <CommonHeader onCartClick={() => setIsCartOpen(true)} />
      {/* <ProductHeader onCartClick={() => setIsCartOpen(true)} /> */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <TrackProductView productId={Number(productId)} />
        {/* <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 bg-white text-gray-900 min-h-screen rounded-3xl"> */}
        {/* Breadcrumb Navigation */}
        {/* <nav className="flex items-center gap-2 text-sm text-gray-500 mb-8">
          <Link href="/" className="hover:text-gray-900">Home</Link>
          <span>/</span>
          {product.category && (
            <> */}
        {/* <Link href={`/categories/${product.category.slug}`} className="hover:text-gray-900">
              {product.category.name} */}
        {/* <Link href={`/categories/${category?.slug}`} className="hover:text-gray-900">
                {category?.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-gray-900 font-medium truncate">{product.name}</span>
        </nav> */}

        {/* Main Product Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Left Column: Product Image Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square w-full bg-gray-100 rounded-2xl overflow-hidden border border-gray-200">
              {product.image ? (
                // <Image
                //   // src={product.image}
                //   src={product.image.startsWith('http') ? product.image : `http://127.0.0.1:8080${product.image}`}
                //   alt={product.name}
                //   fill
                //   priority
                //   className="object-cover"
                // />
                <img
                  src={product.image.startsWith('http') ? product.image : `http://127.0.0.1:8080${product.image}`}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  No Image Available
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Details & Purchasing */}
          <div className="flex flex-col gap-6">
            {/* Title & Brand */}
            <div>
              {product.brand && (
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1 block">
                  {brand?.name}
                </span>
              )}
              <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
              <p className="text-xs text-gray-400 mt-1">SKU: {product.sku}</p>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2">
              <div className="flex items-center text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${i < Math.floor(Number(product.rating))
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-gray-300'
                      }`}
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-gray-700">
                {Number(product.rating).toFixed(1)}
              </span>
              <span className="text-sm text-gray-400">({product.rating_count} reviews)</span>
            </div>

            {/* Pricing */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-gray-900">${price.toFixed(2)}</span>
              {compareAt && compareAt > price && (
                <span className="text-lg text-gray-400 line-through">${compareAt.toFixed(2)}</span>
              )}
            </div>

            {/* Short Description */}
            {product.short_description && (
              <p className="text-gray-600 text-sm leading-relaxed border-t border-b border-gray-100 py-4">
                {product.short_description}
              </p>
            )}

            {/* Stock Status & Dynamic Low Stock Urgency Badge */}
            <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
              {isInStock ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    <span className="text-emerald-700">In Stock</span>
                  </div>

                  {isLowStock ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200 animate-pulse">
                      <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
                      Only {stockQty} left in stock!
                    </span>
                  ) : (
                    <span className="text-gray-500">({stockQty} available)</span>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-1.5">
                  <XCircle className="w-5 h-5 text-red-500" />
                  <span className="text-red-600 font-semibold">Out of Stock</span>
                </div>
              )}
            </div>

            {/* Conditional Rendering: In-Stock Controls vs. Back-in-Stock Subscription */}
            {isInStock ? (
              <>
                {/* Quantity Selector */}
                <div className="flex flex-col gap-2 pt-2">
                  <span className="text-sm font-semibold text-gray-700">Quantity</span>
                  <div className="flex items-center w-32 border border-gray-300 rounded-xl overflow-hidden bg-white h-12 shadow-sm">
                    <button
                      type="button"
                      onClick={handleDecrement}
                      disabled={quantity <= 1}
                      className="w-10 h-full flex items-center justify-center text-gray-500 hover:bg-gray-50 transition disabled:opacity-40"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="flex-1 text-center font-medium text-gray-900 select-none">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={handleIncrement}
                      disabled={quantity >= stockQty}
                      className="w-10 h-full flex items-center justify-center text-gray-500 hover:bg-gray-50 transition disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();

                      const defaultVariant = product.variants?.find(v => v.is_active) || product.variants?.[0];
                      const productVariantId = defaultVariant ? defaultVariant.id : product.id;

                      handleAddToCart(productVariantId, quantity);
                    }}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
                  >
                    <ShoppingBag className="w-5 h-5" />
                    Add to Cart
                  </button>
                  <button
                    className="flex-1 bg-gray-900 hover:bg-black text-white font-semibold py-3 px-6 rounded-xl transition flex items-center justify-center gap-2"
                  >
                    Buy Now
                  </button>
                </div>
              </>
            ) : (
              /* Back in Stock Notification Form (Replaces Add to Cart when stock === 0) */
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 space-y-3">
                <div className="flex items-center gap-2 text-gray-900 font-semibold text-sm">
                  <Bell className="w-4 h-4 text-blue-600" />
                  <span>Notify Me When Available</span>
                </div>
                <p className="text-xs text-gray-600">
                  Enter your email address below and we&apos;ll send you an instant alert as soon as this item is restocked.
                </p>

                {notifyStatus === "subscribed" ? (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-medium text-emerald-700">
                    <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>You&apos;re on the list! We&apos;ll notify you when it&apos;s back.</span>
                  </div>
                ) : (
                  <form onSubmit={handleNotifySubscribe} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      required
                      value={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <button
                      type="submit"
                      disabled={notifyStatus === "loading"}
                      className="rounded-xl bg-gray-900 hover:bg-black disabled:bg-gray-400 px-5 py-2.5 text-sm font-semibold text-white transition shrink-0"
                    >
                      {notifyStatus === "loading" ? "Subscribing..." : "Notify Me"}
                    </button>
                  </form>
                )}

                {notifyStatus === "error" && (
                  <p className="text-xs font-medium text-red-600">{notifyError}</p>
                )}
              </div>
            )}


            {/* Value Badges */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-gray-500" />
                <span>Fast & reliable shipping</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-gray-500" />
                <span>Secure checkout guarantee</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full Description & Key Specifications */}
        <div className="mt-16 border-t border-gray-200 pt-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Detailed Description */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-bold text-gray-900">Product Overview</h2>
              <p className="text-gray-600 leading-relaxed whitespace-pre-line text-sm">
                {product.description || 'No detailed description provided for this product.'}
              </p>
            </div>

            {/* Attributes & Specifications Table */}
            <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 h-fit space-y-4">
              <h3 className="font-semibold text-gray-900">Specifications</h3>

              <dl className="divide-y divide-gray-200 text-sm">
                {product.weight_kg && (
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-gray-500">Weight</dt>
                    <dd className="font-medium text-gray-900">{product.weight_kg} kg</dd>
                  </div>
                )}

                {product.dimensions && (
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-gray-500">Dimensions (L×W×H)</dt>
                    <dd className="font-medium text-gray-900">
                      {product.dimensions.l ?? '-'} x {product.dimensions.w ?? '-'} x {product.dimensions.h ?? '-'} cm
                    </dd>
                  </div>
                )}

                {/* Dynamic Django JSONField Attributes */}
                {product.attributes &&
                  Object.entries(product.attributes).map(([key, val]) => (
                    <div key={key} className="py-2.5 flex justify-between capitalize">
                      <dt className="text-gray-500">{key.replace('_', ' ')}</dt>
                      <dd className="font-medium text-gray-900">{val}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </div>
        </div>
        {bundle && bundle.items?.length > 0 && productNew?.variants?.[0] && (() => {
          const selectedVariant = productNew.variants[0];
          const primaryPrice = Number(selectedVariant.price_override ?? productNew.price);

          return (
            <FrequentlyBoughtTogether
              primaryVariant={{
                id: selectedVariant.id,
                name: `${productNew.name} (${selectedVariant.name})`,
                price: primaryPrice,
                image: selectedVariant.image || productNew.image,
              }}
              bundleItems={bundle.items}
              discountPercentage={Number(bundle.discount_value)}
            />
          );
        })()}
        <RecentlyViewedCarousel excludeProductId={Number(productId)} />
      </div>
      <Footer />

    </>
  );

}