import BrandHubPage, { brandHubMetadata } from "@/components/BrandHubPage";

export const revalidate = 86400;

export const metadata = brandHubMetadata("marriott");

export default function MarriottHotelsDenverPage() {
  return <BrandHubPage brand="marriott" />;
}
