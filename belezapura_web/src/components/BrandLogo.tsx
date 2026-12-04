export function BrandLogo({ className = "w-10 h-10 rounded-2xl" }: { className?: string }) {
  return (
    <img
      src="/logo-geevheitbeauty.jpg"
      alt="GeevheitBeauty"
      className={`${className} object-cover shrink-0 shadow-sm`}
    />
  );
}
