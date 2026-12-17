import React, { useEffect, useState } from 'react';
import { useCronica } from '../context/CronicaContext';
import { resolvePhotoUrl } from '../lib/photoStore';

interface CronicaPhotoProps {
  photoPath?: string;
  legacyDataUrl?: string;
  alt: string;
  className?: string;
}

/**
 * Displays a photo cleanly from the binary IndexedDB Blob cache (or on-demand from
 * private Supabase Storage `cronica-photos`), falling back gracefully to legacy data URLs.
 */
export const CronicaPhoto: React.FC<CronicaPhotoProps> = ({
  photoPath,
  legacyDataUrl,
  alt,
  className = 'w-full rounded-xl object-cover',
}) => {
  const { cloudUser } = useCronica();
  const [src, setSrc] = useState<string | null>(legacyDataUrl || null);

  useEffect(() => {
    let active = true;
    if (photoPath) {
      resolvePhotoUrl(photoPath, cloudUser?.id).then((url) => {
        if (!active) return;
        if (url) setSrc(url);
        else if (legacyDataUrl) setSrc(legacyDataUrl);
      });
    } else if (legacyDataUrl) {
      setSrc(legacyDataUrl);
    } else {
      setSrc(null);
    }
    return () => {
      active = false;
    };
  }, [photoPath, legacyDataUrl, cloudUser?.id]);

  if (!src) return null;
  return <img src={src} alt={alt} className={className} loading="lazy" />;
};
