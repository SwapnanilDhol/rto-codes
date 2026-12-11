import { getDatasetRows } from "@/lib/dataset";

export const dynamic = "force-static";

function escapeCsv(value: string) {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function GET() {
  const header = ["code", "office", "state", "state_code", "alternate_codes", "url"];
  const lines = getDatasetRows().map((row) =>
    [row.code, row.office, row.state, row.stateCode, row.alternateCodes.join(" "), row.url]
      .map(escapeCsv)
      .join(",")
  );

  return new Response([header.join(","), ...lines].join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="india-rto-codes.csv"',
      "Access-Control-Allow-Origin": "*",
    },
  });
}
