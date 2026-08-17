import React, { useState } from 'react';
import { ImageOff, Sparkles } from 'lucide-react';
import type { SportCategory } from '../types';

// Curated high quality legal Unsplash imagery per sport
const SPORT_FALLBACKS: Record<string, string> = {
  Cricket: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80',
  Football: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80',
  'American Football': 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=1200&q=80',
  Tennis: 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=1200&q=80',
  Baseball: 'https://images.unsplash.com/photo-1508344928928-7165b67de128?auto=format&fit=crop&w=1200&q=80',
  Athletics: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
  Basketball: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1200&q=80',
  Motorsport: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
  'Other Sports': 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=1200&q=80',
  All: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
};

interface SafeNewsImageProps {
  src?: string;
  alt: string;
  category?: SportCategory | string;
  className?: string;
  containerClassName?: string;
  loading?: 'lazy' | 'eager';
}

export const SafeNewsImage: React.FC<SafeNewsImageProps> = ({
  src,
  alt,
  category = 'All',
  className = 'h-full w-full object-cover',
  containerClassName = '',
  loading = 'lazy',
}) => {
  const fallbackUrl = SPORT_FALLBACKS[category] || SPORT_FALLBACKS['All'];
  const [currentSrc, setCurrentSrc] = useState<string>(src || fallbackUrl);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // If prop changes, sync currentSrc
  React.useEffect(() => {
    if (src) {
      setCurrentSrc(src);
      setHasError(false);
      setIsLoaded(false);
    }
  }, [src]);

  const handleError = () => {
    if (!hasError && currentSrc !== fallbackUrl) {
      setCurrentSrc(fallbackUrl);
      setHasError(true);
    }
  };

  return (
    <div className={`relative w-full h-full bg-slate-950 overflow-hidden ${containerClassName}`}>
      {/* Shimmer / Skeleton placeholder while image is downloading */}
      {!isLoaded && (
        <div className="absolute inset-0 bg-slate-900 animate-pulse flex items-center justify-center">
          <div className="h-6 w-6 rounded-full border-2 border-slate-700 border-t-rose-500 animate-spin opacity-40" />
        </div>
      )}

      <img
        src={currentSrc}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onLoad={() => setIsLoaded(true)}
        onError={handleError}
        className={`${className} transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
