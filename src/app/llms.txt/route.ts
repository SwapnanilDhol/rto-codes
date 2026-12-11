import { indiaStatesWithDistricts } from "@/data/districts";
import { posts } from "@/data/posts";
import { siteConfig, siteStats } from "@/lib/site";
import { getStateChipLabel, getStateUrl } from "@/lib/state-content";

export const dynamic = "force-static";

// A plain-text guide to the site for AI assistants and answer engines (llmstxt.org format).
export function GET() {
  const { url } = siteConfig;
  const states = [...indiaStatesWithDistricts].sort((a, b) => a.name.localeCompare(b.name));

  const stateLines = states.map((state) => {
    const first = state.districts[0].rtoCode;
    const last = state.districts[state.districts.length - 1].rtoCode;
    const range = state.districts.length > 1 ? `${first} to ${last}` : first;
    const count = `${state.districts.length} ${state.districts.length === 1 ? "code" : "codes"}`;
    return `- [${state.name} (${getStateChipLabel(state.code)})](${url}${getStateUrl(state)}): ${count}, ${range}`;
  });

  const postLines = posts.map(
    (post) => `- [${post.title}](${url}/blog/${post.slug}): ${post.description}`
  );

  const body = `# ${siteConfig.name}

> A lookup for India's vehicle registration (RTO) codes: ${siteStats.totalCodes} codes across ${siteStats.totalStates} states and union territories, each mapped to its transport office or region.

An Indian number plate such as "MH 12 AB 1234" starts with a two-letter state code (MH is Maharashtra) and an office number (12). Together they form the RTO code, MH-12, which identifies where the vehicle was registered. The remaining letters and digits are the individual vehicle's series.

Every code has its own page at ${url}/codes/{code} in lowercase, for example ${url}/codes/mh-12. Codes typed without the hyphen (${url}/codes/mh12) redirect to the same page.

To look up by place instead, use ${url}/places/{place}, for example ${url}/places/mumbai. A place with one code redirects to that code's page; a place with several lists them all.

## Tools

- [Number plate decoder](${url}/decode): explains a full vehicle number, including BH series plates. A plate can be passed in the URL, for example ${url}/decode?plate=MH12AB1234
- [Places index](${url}/places): every city, town and district in the dataset with its codes
- [Interactive map lookup](${url}): browse codes by state on a map

## Data

- [All codes as JSON](${url}/data/codes.json): every code with its office or region, state, alternate marks, and page URL
- [All codes as CSV](${url}/data/codes.csv): the same data as a spreadsheet-friendly file
- [State transport statistics](${url}/data): vehicle population and office counts for states where figures are available

The code dataset was last updated on ${siteConfig.dataUpdated}.

## States and union territories

${stateLines.join("\n")}

## Guides

${postLines.join("\n")}

## Notes

- Office and region names are as recorded in the ${siteConfig.name} dataset and may differ slightly from the official name of the registering authority.
- Telangana plates carry either TG (new registrations since March 2024) or TS (older vehicles). Both marks point to the same offices; pages are listed under TS with TG as the alternate.
- BH (Bharat) series plates are written year, BH, four digits, then one or two letters (22 BH 1234 AA) and carry no state or office code.
- [All states](${url}/states) and the [interactive map lookup](${url}) cover the same data as the pages above.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
