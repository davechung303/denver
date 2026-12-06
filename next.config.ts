import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ads.txt is hosted and kept current by Journey by Mediavine. Do not replace with a static copy.
  async redirects() {
    return [
      {
        source: "/ads.txt",
        destination: "https://adstxt.journeymv.com/sites/f494f2f2-ff08-4eff-ac21-b0b6c2d43c15/ads.txt",
        permanent: true,
      },
      // The airport hotel category page and the editorial airport guide split
      // "hotels near denver airport" (both ranked ~45). The guide is the conversion page.
      // City Park and Denver Zoo pages were ~200 m apart and split the same queries. Merged into the zoo URL.
      { source: "/hotels/near-city-park", destination: "/hotels/near-denver-zoo", permanent: true },
      { source: "/denver/airport/hotels", destination: "/hotels/near-denver-airport", permanent: true },
      { source: "/denver/airport/hotels/page/:n", destination: "/hotels/near-denver-airport", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "places.googleapis.com",
        pathname: "/v1/**",
      },
    ],
  },
};

export default nextConfig;
