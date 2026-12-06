import BrandHubPage, { brandHubMetadata } from "@/components/BrandHubPage";

export const revalidate = 86400;

export const metadata = brandHubMetadata("hyatt");

export default function HyattHotelsDenverPage() {
  return <BrandHubPage brand="hyatt" />;
}
