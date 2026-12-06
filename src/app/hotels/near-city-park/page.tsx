import { permanentRedirect } from "next/navigation";

// Merged into /hotels/near-denver-zoo (Dec 2026). next.config.ts also 301s this path.
export default function HotelsNearCityParkPage() {
  permanentRedirect("/hotels/near-denver-zoo");
}
