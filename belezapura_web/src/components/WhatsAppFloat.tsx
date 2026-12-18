import { useState } from "react";

// Número do WhatsApp comercial (formato internacional, só números: 55 + DDD + número)
const WHATSAPP_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) || "5511972808075";
const WHATSAPP_MESSAGE = "Olá! Vim pelo site do LotusControl e gostaria de saber mais sobre a agenda inteligente.";

export const whatsappLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

export function WhatsAppIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M16.004 3.2C8.94 3.2 3.2 8.94 3.2 16c0 2.256.59 4.46 1.712 6.404L3.2 28.8l6.57-1.69A12.74 12.74 0 0 0 16.004 28.8C23.06 28.8 28.8 23.06 28.8 16S23.06 3.2 16.004 3.2Zm0 23.28a10.6 10.6 0 0 1-5.4-1.48l-.388-.23-3.9 1.004 1.04-3.8-.252-.4A10.5 10.5 0 0 1 5.5 16c0-5.79 4.71-10.5 10.504-10.5 5.79 0 10.496 4.71 10.496 10.5s-4.706 10.48-10.496 10.48Zm5.756-7.86c-.316-.158-1.868-.92-2.158-1.026-.29-.106-.5-.158-.71.158-.21.316-.816 1.026-1 1.236-.184.21-.368.238-.684.08-.316-.158-1.334-.492-2.54-1.568-.94-.838-1.574-1.872-1.758-2.188-.184-.316-.02-.486.138-.644.142-.142.316-.368.474-.552.158-.184.21-.316.316-.526.106-.21.052-.394-.026-.552-.08-.158-.71-1.712-.974-2.344-.256-.616-.516-.532-.71-.542l-.604-.01c-.21 0-.552.08-.842.394-.29.316-1.104 1.08-1.104 2.632s1.13 3.052 1.288 3.262c.158.21 2.222 3.392 5.384 4.756.752.324 1.34.518 1.798.664.756.24 1.444.206 1.988.124.606-.09 1.868-.764 2.132-1.502.264-.738.264-1.37.184-1.502-.078-.132-.288-.21-.604-.368Z" />
    </svg>
  );
}

/** Botão pequeno do WhatsApp flutuando no canto da página. */
export function WhatsAppFloat() {
  const [hovered, setHovered] = useState(false);

  return (
    <a
      href={whatsappLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com a equipe LotusControl no WhatsApp"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-[60] group flex items-center gap-2"
    >
      <span
        className={`hidden sm:inline-block whitespace-nowrap rounded-full bg-white text-[#1F1A1C] text-xs font-semibold px-3 py-1.5 shadow-md border border-[#EFE4E6] transition-all duration-200 ${
          hovered ? "opacity-100 translate-x-0" : "opacity-0 translate-x-2 pointer-events-none"
        }`}
      >
        Fale com a gente
      </span>
      <span className="relative flex items-center justify-center w-12 h-12 rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-600/30 transition-transform duration-200 group-hover:scale-110">
        <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-40 animate-ping [animation-duration:2.5s]" />
        <WhatsAppIcon className="relative w-6 h-6" />
      </span>
    </a>
  );
}
