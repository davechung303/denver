import BrandHubPage, { brandHubMetadata } from "@/components/BrandHubPage";

export const revalidate = 86400;

export const metadata = brandHubMetadata("hilton");

export default function HiltonHotelsDenverPage() {
  return <BrandHubPage brand="hilton" />;
}
