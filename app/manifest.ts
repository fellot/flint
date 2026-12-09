import type { MetadataRoute } from 'next';

// Served at /manifest.webmanifest. Chrome, Edge and Android only need this file
// and the PNG icons to offer "Install"; iOS uses the apple-* metadata in layout.tsx.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Flint Cellar',
    short_name: 'Flint',
    description: 'Your personal wine cellar: bottles, tastings and pairings.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fbf8f5',
    theme_color: '#851c38',
    categories: ['food', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Cellar journal', short_name: 'Journal', url: '/cellar-journal', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Ask the sommelier', short_name: 'Sommelier', url: '/sommelier', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
