"use client"

import { useMemo } from "react"
import { MapContainer, Marker, TileLayer } from "react-leaflet"
import "leaflet/dist/leaflet.css"

import { cn } from "@workspace/ui/lib/utils"

import {
  MAP_FRAME_CLASS,
  pinIcon,
  TILE_ATTRIBUTION,
  TILE_REFERRER_POLICY,
  TILE_URL,
} from "@/components/site/map/map-shared"

const ZOOM = 16

/**
 * Read-only map with the venue's pin, for the booking page. Scrolling the page
 * never zooms it; use the buttons or pinch. Loaded client-side only.
 */
function VenueMap({
  latitude,
  longitude,
  name,
  className,
}: {
  latitude: number
  longitude: number
  name: string
  className?: string
}) {
  const icon = useMemo(() => pinIcon(), [])
  return (
    <div
      aria-label={`Map showing where ${name} is`}
      className={cn(MAP_FRAME_CLASS, "h-56 sm:h-64", className)}
      role="group"
    >
      <MapContainer
        center={[latitude, longitude]}
        className="size-full"
        scrollWheelZoom={false}
        zoom={ZOOM}
      >
        <TileLayer
          attribution={TILE_ATTRIBUTION}
          maxZoom={19}
          referrerPolicy={TILE_REFERRER_POLICY}
          url={TILE_URL}
        />
        <Marker
          icon={icon}
          keyboard={false}
          position={[latitude, longitude]}
          title={name}
        />
      </MapContainer>
    </div>
  )
}

export { VenueMap }
