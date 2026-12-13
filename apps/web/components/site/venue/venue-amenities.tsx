"use client"

import { motion } from "framer-motion"
import {
  ArmchairIcon,
  CircleCheckIcon,
  CoffeeIcon,
  DropletIcon,
  LightbulbIcon,
  LockKeyholeIcon,
  ShoppingBagIcon,
  ShowerHeadIcon,
  SquareParkingIcon,
  ToiletIcon,
  WifiIcon,
} from "lucide-react"

import { amenityKind, type AmenityKind } from "@/lib/venues/amenity-kind"

// Lucide has no paddle, so draw one on the same 24px grid.
function PaddleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      {...props}
    >
      <rect height="13" rx="4.5" width="11" x="6.5" y="2" />
      <path d="M11 15v7h2v-7" />
    </svg>
  )
}

const ICONS: Record<
  AmenityKind,
  (props: React.SVGProps<SVGSVGElement>) => React.ReactNode
> = {
  parking: SquareParkingIcon,
  restroom: ToiletIcon,
  water: DropletIcon,
  lockers: LockKeyholeIcon,
  paddle: PaddleIcon,
  shop: ShoppingBagIcon,
  seating: ArmchairIcon,
  cafe: CoffeeIcon,
  shower: ShowerHeadIcon,
  wifi: WifiIcon,
  lights: LightbulbIcon,
  other: CircleCheckIcon,
}

const EASE = [0.22, 1, 0.36, 1] as const

/** What the venue offers: two tiles a row on phones, filling wider screens. */
function VenueAmenities({ amenities }: { amenities: string[] }) {
  if (!amenities.length) return null
  return (
    <motion.ul
      aria-label="Amenities"
      className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]"
      initial="hidden"
      transition={{ staggerChildren: 0.04, delayChildren: 0.15 }}
      animate="show"
    >
      {amenities.map((amenity) => {
        const Icon = ICONS[amenityKind(amenity)]
        return (
          <motion.li
            className="flex min-h-12 min-w-0 items-center gap-2.5 rounded-2xl border border-border bg-card px-3 py-2.5"
            key={amenity}
            variants={{
              hidden: { opacity: 0, y: 10 },
              show: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.35, ease: EASE },
              },
            }}
          >
            <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <span className="min-w-0 text-sm font-medium break-words">
              {amenity}
            </span>
          </motion.li>
        )
      })}
    </motion.ul>
  )
}

export { VenueAmenities }
