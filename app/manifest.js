export default function manifest() {
  return {
    name: 'Financify – Staff Time Tracking & Wages',
    short_name: 'Financify',
    description: 'Staff scheduling, time tracking and wage calculation for event and staffing businesses.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0f1d3d',
    icons: [{ src: '/logo/logo.png', sizes: '979x979', type: 'image/png', purpose: 'any' }],
  }
}
