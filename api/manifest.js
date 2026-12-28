// QR 공유 주소마다 따로 설치되는 웹앱 manifest (설치한 앱을 열면 그 공유가 바로 열림)
export default function handler(req, res) {
  const h = String(req.query?.h || '');
  const ok = /^v-[0-9a-f]{20}$/.test(h);
  const start = ok ? `/#${h}` : '/';
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.status(200).send(JSON.stringify({
    id: ok ? `/?app=${h}` : '/',
    name: '우리 반 스케치북',
    short_name: '스케치북',
    start_url: start,
    scope: '/',
    display: 'fullscreen',
    display_override: ['fullscreen', 'standalone'],
    orientation: 'landscape',
    background_color: '#241a11',
    theme_color: '#241a11',
    lang: 'ko',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  }));
}
