import { getDatasetRows } from "@/lib/dataset";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const codes = getDatasetRows();

  return Response.json(
    {
      name: "India RTO registration codes",
      description:
        "Vehicle registration (RTO) codes for India, each mapped to its transport office or region and its state or union territory.",
      source: siteConfig.url,
      updated: siteConfig.dataUpdated,
      count: codes.length,
      codes,
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
