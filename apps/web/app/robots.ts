import type { MetadataRoute } from "next"
import { robotsRules } from "@/lib/site/seo"

export default function robots(): MetadataRoute.Robots {
  return robotsRules(process.env)
}
