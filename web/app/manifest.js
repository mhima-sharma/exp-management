export default function manifest() {
  return {
    name: 'ExpenseHub', short_name: 'ExpenseHub',
    description: 'Track income, expenses and budgets in one place.',
    id: '/', start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait',
    // The OS-generated launch splash uses this colour + the icon, so they match the in-app splash.
    background_color: '#5b4cf0', theme_color: '#5b4cf0', categories: ['finance', 'productivity'],
    icons: [
      { src: '/icons/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
