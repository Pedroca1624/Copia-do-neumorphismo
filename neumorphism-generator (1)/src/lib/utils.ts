import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function colorLuminance(hex: string, lum: number) {
  // Validate hex format
  let cleanHex = String(hex).replace(/[^0-9a-f]/gi, '');
  if (cleanHex.length < 6) {
    cleanHex = cleanHex[0] + cleanHex[0] + cleanHex[1] + cleanHex[1] + cleanHex[2] + cleanHex[2];
  }
  
  lum = lum || 0;
  let rgb = "#", c, i;
  for (i = 0; i < 3; i++) {
    c = parseInt(cleanHex.substr(i * 2, 2), 16);
    c = Math.round(Math.min(Math.max(0, c + (c * lum)), 255)).toString(16);
    rgb += ("00" + c).substr(c.length);
  }
  return rgb;
}
