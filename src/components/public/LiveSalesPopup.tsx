"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { pickWeightedProduct } from "@/lib/popup-priority";

const NAMES = [
  "Ahmed", "Fatima", "Ali", "Ayesha", "Usman", "Zainab", "Bilal", "Sara", "Hamza", "Hira", 
  "Tariq", "Sana", "Shahzaib", "Zoya", "Zubair", "Laiba", "Kashif", "Maryam", "Omer", "Hania", 
  "Saad", "Areeba", "Mustafa", "Amna", "Noman", "Eshal", "Fahad", "Minahil", "Haris", "Alisha",
  "Imran", "Maham", "Asad", "Khadija", "Salman", "Rimsha", "Yasir", "Sadia", "Zeeshan", "Tayyaba",
  "Farhan", "Rida", "Junaid", "Dua"
];
const CITIES = [
  "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", 
  "Sialkot", "Gujranwala", "Hyderabad", "Bahawalpur", "Sargodha", "Sukkur", "Jhang", "Sheikhupura", 
  "Larkana", "Gujrat", "Mardan", "Kasur", "Rahim Yar Khan", "Sahiwal", "Okara", "Wah Cantt", 
  "Dera Ghazi Khan", "Mirpur"
];
const TIMES = ["Just now", "2 minutes ago", "5 minutes ago", "12 minutes ago", "1 hour ago", "15 minutes ago", "Yesterday"];

type Product = {
  id: string;
  name: string;
  slug: string;
  priceInPaisa: number;
  popupPriority?: number | null;
  images: Array<{ url: string; isCover: boolean }>;
};

export function LiveSalesPopup() {
  const pathname = usePathname();
  const [products, setProducts] = useState<Product[]>([]);
  const [visible, setVisible] = useState(false);
  const [currentSale, setCurrentSale] = useState<{name: string; city: string; time: string; product: Product | null}>({
    name: "", city: "", time: "", product: null
  });

  useEffect(() => {
    fetch("/api/products?limit=25&sortBy=sales")
      .then(r => r.json())
      .then(data => {
        if (data.products) setProducts(data.products);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (products.length === 0) return;

    let timeoutId: NodeJS.Timeout;
    let hideTimeoutId: NodeJS.Timeout;

    const showNextSale = () => {
      const randomProduct = pickWeightedProduct(products);
      if (!randomProduct) return;

      const randomName = NAMES[Math.floor(Math.random() * NAMES.length)];
      const randomCity = CITIES[Math.floor(Math.random() * CITIES.length)];
      const randomTime = TIMES[Math.floor(Math.random() * TIMES.length)];

      setCurrentSale({
        name: randomName,
        city: randomCity,
        time: randomTime,
        product: randomProduct,
      });

      setVisible(true);

      // Hide after 12 seconds
      hideTimeoutId = setTimeout(() => {
        setVisible(false);
        // Schedule next popup after 10-25 seconds (since the popup stays longer now)
        const isMobile = window.innerWidth < 640;
        const nextDelay = isMobile 
          ? Math.floor(Math.random() * 20000) + 30000 // 30-50s on mobile
          : Math.floor(Math.random() * 10000) + 15000; // 15-25s on desktop
        
        timeoutId = setTimeout(showNextSale, nextDelay);
      }, 12000);
    };

    // Initial delay before first popup
    const initialDelay = Math.floor(Math.random() * 8000) + 5000;
    timeoutId = setTimeout(showNextSale, initialDelay);

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(hideTimeoutId);
    };
  }, [products]);

  // Exclude certain paths from showing the popup
  const isExcluded = 
    pathname.includes("/products/") || 
    pathname === "/cart" || 
    pathname === "/checkout" || 
    pathname.startsWith("/admin");

  if (isExcluded) return null;

  if (!currentSale.product || !visible) return null;

  return (
    <div 
      className={`fixed bottom-24 sm:bottom-6 sm:left-6 left-4 z-40 bg-surface border border-border shadow-2xl rounded-2xl p-2 sm:p-3 pr-6 sm:pr-8 flex items-center gap-2 sm:gap-3 transition-all duration-500 transform ${
        visible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0 pointer-events-none"
      } w-[calc(100vw-2rem)] max-w-[320px] sm:w-auto sm:max-w-sm`}
    >
      {/* Product Image */}
      <Link href={`/products/${currentSale.product.slug}`} className="relative w-10 h-10 sm:w-14 sm:h-14 rounded-lg overflow-hidden border border-border shrink-0 bg-surface">
        <Image 
          src={currentSale.product.images?.[0]?.url || "/placeholder.jpg"} 
          alt={currentSale.product.name}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 40px, 56px"
        />
      </Link>

      {/* Sale Info */}
      <div className="flex-1 min-w-0 pr-4 sm:pr-8">
        <p className="text-[9px] sm:text-[10px] text-muted font-semibold mb-0.5">
          <span className="font-bold text-text">{currentSale.name}</span> from {currentSale.city} just bought
        </p>
        <Link href={`/products/${currentSale.product.slug}`} className="text-[10px] sm:text-xs font-bold text-brand hover:text-accent transition-colors line-clamp-1">
          {currentSale.product.name}
        </Link>
        <div className="flex items-center justify-between mt-0.5 sm:mt-1">
          <p className="font-display text-[10px] sm:text-xs font-bold text-accent">
            {formatPrice(currentSale.product.priceInPaisa)}
          </p>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <p className="text-[8px] sm:text-[9px] text-muted font-medium flex items-center gap-1">
              <span className="inline-block w-1 sm:w-1.5 h-1 sm:h-1.5 rounded-full bg-green-500" />
              {currentSale.time}
            </p>
            <Link 
              href={`/products/${currentSale.product.slug}`}
              className="text-[8px] sm:text-[9px] bg-accent/10 text-accent font-bold px-1.5 sm:px-2 py-0.5 rounded hover:bg-accent hover:text-white transition-colors"
            >
              View
            </Link>
          </div>
        </div>
      </div>

      {/* Close Button manually */}
      <button 
        onClick={() => setVisible(false)}
        className="absolute top-2 right-2 text-muted hover:text-text p-1 transition-colors"
        aria-label="Close"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
  );
}
