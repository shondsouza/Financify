import { ImageResponse } from 'next/og'

// Social preview image (Open Graph / Twitter) generated at build time.
export const alt = 'Financify – track time, pay & teams all in one place'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center',
          padding: '80px', background: 'linear-gradient(135deg, #0f1d3d 0%, #1e3a8a 60%, #2563eb 100%)', color: 'white',
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700, opacity: 0.85 }}>Financify</div>
        <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, marginTop: 24, letterSpacing: '-0.02em' }}>
          Track time, pay & teams
        </div>
        <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, color: '#93c5fd', letterSpacing: '-0.02em' }}>
          all in one place
        </div>
        <div style={{ fontSize: 30, marginTop: 36, opacity: 0.8, maxWidth: 900 }}>
          Shift scheduling, time tracking and automatic wages for event & staffing teams.
        </div>
      </div>
    ),
    size,
  )
}
