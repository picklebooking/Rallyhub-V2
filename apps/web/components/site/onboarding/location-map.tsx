"use client"

import { useEffect, useMemo, useRef } from "react"
import type L from "leaflet"
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet"
import "leaflet/dist/leaflet.css"

import {
  MAP_FRAME_CLASS,
  pinIcon,
  TILE_ATTRIBUTION,
  TILE_REFERRER_POLICY,
  TILE_URL,
} from "@/components/site/map/map-shared"

type Pin = { latitude: number; longitude: number }

/** Centre of the Philippines, shown until the owner places a pin. */
const PH_CENTER: [number, number] = [12.8797, 121.774]
const PH_ZOOM = 5
const PIN_ZOOM = 17

function ClickToPlace({
  onPlace,
}: {
  onPlace: (latitude: number, longitude: number) => void
}) {
  useMapEvents({
    click(event) {
      // wrap() keeps the longitude in -180..180 if the map was panned past the date line.
      const { lat, lng } = event.latlng.wrap()
      onPlace(lat, lng)
    },
  })
  return null
}

/** Moves the map when the pin changes from outside it (e.g. "Use my location"). */
function FollowPin({
  pin,
  skipRef,
}: {
  pin: Pin | null
  skipRef: React.RefObject<boolean>
}) {
  const map = useMap()
  const latitude = pin?.latitude
  const longitude = pin?.longitude
  useEffect(() => {
    if (skipRef.current) {
      skipRef.current = false
      return
    }
    if (latitude === undefined || longitude === undefined) return
    map.flyTo([latitude, longitude], Math.max(map.getZoom(), PIN_ZOOM), {
      duration: 0.6,
    })
  }, [latitude, longitude, map, skipRef])
  return null
}

/**
 * Click the map or drag the pin to mark the entrance. Tiles are OpenStreetMap,
 * so the attribution must stay visible. Loaded client-side only (Leaflet needs `window`).
 */
function LocationMap({
  pin,
  onChange,
}: {
  pin: Pin | null
  onChange: (latitude: number, longitude: number) => void
}) {
  const icon = useMemo(() => pinIcon(), [])
  // The pin was moved on the map itself, so the map does not need to chase it.
  const fromMapRef = useRef(false)
  const place = (latitude: number, longitude: number) => {
    fromMapRef.current = true
    onChange(latitude, longitude)
  }

  return (
    <div
      className={`${MAP_FRAME_CLASS} h-72`}
      role="application"
      aria-label="Map. Click to place a pin on your venue entrance, or drag the pin."
    >
      <MapContainer
        center={pin ? [pin.latitude, pin.longitude] : PH_CENTER}
        className="size-full"
        scrollWheelZoom={false}
        zoom={pin ? PIN_ZOOM : PH_ZOOM}
      >
        <TileLayer
          attribution={TILE_ATTRIBUTION}
          maxZoom={19}
          referrerPolicy={TILE_REFERRER_POLICY}
          url={TILE_URL}
        />
        <ClickToPlace onPlace={place} />
        <FollowPin pin={pin} skipRef={fromMapRef} />
        {pin ? (
          <Marker
            draggable
            eventHandlers={{
              dragend(event) {
                const { lat, lng } = (event.target as L.Marker)
                  .getLatLng()
                  .wrap()
                place(lat, lng)
              },
            }}
            icon={icon}
            position={[pin.latitude, pin.longitude]}
            title="Your venue entrance"
          />
        ) : null}
      </MapContainer>
    </div>
  )
}

export { LocationMap }
