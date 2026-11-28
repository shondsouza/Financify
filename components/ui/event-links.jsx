'use client'

import { useState } from 'react'
import { MapPin, Navigation } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { eventShareText, mapsDirectionsUrl, mapsEmbedUrl, whatsappUrl } from '@/lib/integrationsClient'

export function WhatsAppIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.8h-.01a9.9 9.9 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.83 9.83 0 0 1 7 2.9 9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.9 9.88zm8.42-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.6 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.48-8.4z" />
    </svg>
  )
}

// "Map" (opens an embedded Google Map + Directions) and "Share" (WhatsApp) for an event.
export function EventLinks({ event, compact = false }) {
  const [mapOpen, setMapOpen] = useState(false)
  if (!event) return null
  return (
    <>
      {event.location && (
        <Button variant="outline" size="sm" onClick={() => setMapOpen(true)} title="Show on map">
          <MapPin className="h-4 w-4" />
          {!compact && <span className="hidden sm:inline">Map</span>}
        </Button>
      )}
      <Button variant="outline" size="sm" asChild title="Share on WhatsApp">
        <a href={whatsappUrl(eventShareText(event))} target="_blank" rel="noreferrer">
          <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
          {!compact && <span className="hidden sm:inline">Share</span>}
        </a>
      </Button>

      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{event.title}</DialogTitle>
            <DialogDescription className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" /> {event.location}
            </DialogDescription>
          </DialogHeader>
          {mapOpen && (
            <iframe
              title={`Map of ${event.location}`}
              src={mapsEmbedUrl(event.location)}
              className="h-[360px] w-full rounded-xl border border-border"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          )}
          <div className="flex justify-end">
            <Button asChild>
              <a href={mapsDirectionsUrl(event.location)} target="_blank" rel="noreferrer">
                <Navigation className="h-4 w-4" /> Get directions
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
