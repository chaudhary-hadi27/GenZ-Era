"use client";

import { useEffect, useState } from "react";

interface CartTrustBoxesProps {
  productIds?: string[];
}

export function CartTrustBoxes(_props: CartTrustBoxesProps) {
  const [whatsappLink, setWhatsappLink] = useState<string | null>(null);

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
    </div>
  );
}
