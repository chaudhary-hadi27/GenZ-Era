"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LiveBuyerCounter } from "./LiveBuyerCounter";

interface CartTrustBoxesProps {
  productIds: string[];
}

export function CartTrustBoxes({ productIds }: CartTrustBoxesProps) {
  const [whatsappLink, setWhatsappLink] = useState<string | null>(null);
  const [blogs, setBlogs] = useState<any[]>([]);

  useEffect(() => {
    // Fetch settings for WhatsApp link
    fetch("/api/settings/public")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings?.whatsappGroupLink) {
          setWhatsappLink(data.settings.whatsappGroupLink);
        }
      })
      .catch(() => {});

    // Fetch latest 2 blogs
    fetch("/api/blog?limit=2")
      .then((res) => res.json())
      .then((data) => {
        if (data.posts) {
          setBlogs(data.posts);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col gap-3 mt-4">
      {/* Box 1: WhatsApp Community */}
      {whatsappLink ? (
        <a 
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 bg-green-50/80 border border-green-200/60 hover:border-green-400 hover:bg-green-100/50 hover:-translate-y-0.5 transition-all w-full rounded-2xl p-3 shadow-sm group"
        >
          <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center shrink-0 shadow-inner group-hover:scale-110 transition-transform">
            {/* Simple WhatsApp-style icon */}
            <svg viewBox="0 0 24 24" fill="white" className="w-6 h-6">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564c.173.087.289.129.332.202.043.073.043.423-.101.827z"/>
            </svg>
          </div>
          <div>
            <div className="font-extrabold text-green-900 text-[13px] leading-tight group-hover:text-green-700 transition-colors">
              Join Our FREE WhatsApp Group 🚀
            </div>
            <div className="text-[11px] text-green-800/80 font-medium leading-snug mt-0.5">
              Get exclusive discount codes & updates
            </div>
          </div>
        </a>
      ) : null}

      {/* Box 2: Viewing Counter (Urgency) */}
      <div className="flex flex-col gap-1.5 bg-red-50/80 border border-red-200/60 rounded-2xl p-3 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)] shrink-0" />
          <span className="text-[12px] font-bold text-red-700 leading-snug">
            Items in your cart are in high demand
          </span>
        </div>
        <div className="-mt-1">
          <LiveBuyerCounter productIds={productIds} className="mt-2 mb-0.5" />
        </div>
      </div>

      {/* Box 3: Blog Teasers (SEO & Engagement) */}
      {blogs.length > 0 && (
        <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-3 shadow-sm mt-1">
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="text-[12px] font-bold text-brand uppercase tracking-wider flex items-center gap-1.5">
              <span className="text-base">📝</span> Latest reads
            </h4>
          </div>
          <div className="space-y-2">
            {blogs.map((b) => (
              <Link 
                key={b.id} 
                href={`/blog/${b.slug}`}
                className="group flex gap-2.5 items-center p-2 rounded-xl hover:bg-surface transition-all border border-transparent hover:border-accent/20 hover:shadow-sm"
              >
                {b.coverImageUrl ? (
                  <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-blue-100 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={b.coverImageUrl} alt={b.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded bg-blue-100 text-blue-500 flex items-center justify-center shrink-0">
                    <span className="text-xs font-bold leading-none">{b.title.charAt(0)}</span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[11px] text-brand truncate group-hover:text-blue-600 transition-colors">
                    {b.title}
                  </div>
                  <div className="text-[10px] text-muted truncate mt-0.5">
                    {b.excerpt || `Read by ${b.authorName}`}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
