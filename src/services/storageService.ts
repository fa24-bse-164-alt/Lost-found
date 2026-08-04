import { supabase } from '../lib/supabase';

const BUCKET_NAME = 'item-images';

/**
 * Compresses an image File or Data URL to a lightweight Base64 string.
 */
export const compressImage = (fileOrDataUrl: File | string, maxWidth = 800, quality = 0.7): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    const handleLoad = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxWidth || height > maxWidth) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxWidth) / height);
          height = maxWidth;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      } else {
        resolve(typeof fileOrDataUrl === 'string' ? fileOrDataUrl : '');
      }
    };

    img.onerror = () => {
      resolve(typeof fileOrDataUrl === 'string' ? fileOrDataUrl : '');
    };

    if (typeof fileOrDataUrl === 'string') {
      img.src = fileOrDataUrl;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(fileOrDataUrl);
    }
  });
};

/**
 * Uploads a File or Base64 data URL to Supabase Storage.
 * Falls back gracefully to compressed data URL if storage upload fails.
 */
export const uploadItemImage = async (fileOrDataUrl: File | string, fileNamePrefix: string = 'item'): Promise<string | null> => {
  try {
    const compressedDataUrl = await compressImage(fileOrDataUrl);

    let file: Blob;
    let extension = 'jpg';

    if (compressedDataUrl) {
      const res = await fetch(compressedDataUrl);
      file = await res.blob();
    } else if (typeof fileOrDataUrl !== 'string') {
      file = fileOrDataUrl;
    } else {
      return compressedDataUrl || null;
    }

    const filePath = `${fileNamePrefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${extension}`;

    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.warn('Supabase Storage upload fallback to compressed data URL:', error.message);
      return compressedDataUrl || null;
    }

    const { data: publicUrlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(data.path);

    return publicUrlData.publicUrl || compressedDataUrl;
  } catch (err) {
    console.error('Image upload failed, returning compressed fallback:', err);
    return typeof fileOrDataUrl === 'string' ? fileOrDataUrl : null;
  }
};

