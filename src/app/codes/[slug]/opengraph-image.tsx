import { ImageResponse } from "next/og";
import { renderSocialCard } from "@/lib/social-card";
import { getCodeBySlug, getStateChipLabel } from "@/lib/state-content";

export const alt = "RTO code preview card";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function CodeOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const record = getCodeBySlug(slug);

  // Unknown slug: the page itself 404s or redirects, so the generic card is fine here.
  if (!record) return new ImageResponse(renderSocialCard(), size);

  const { state, district } = record;
  const index = state.districts.findIndex((entry) => entry.id === district.id);
  const neighbours = state.districts
    .slice(Math.max(0, index - 1), index + 3)
    .map((entry) => entry.rtoCode);

  return new ImageResponse(
    renderSocialCard({
      eyebrow: `${state.name} RTO code`,
      titleLines: [[district.rtoCode, ...(district.alternateCodes ?? [])].join(" / ")],
      description: `${district.rtoCode} is the vehicle registration code for ${district.name.trim()}, ${state.name}.`,
      chips: neighbours,
      plateText: `${district.rtoCode.replace(/-/g, " ")} PK 1310`,
      stats: [
        { label: "State prefix", value: getStateChipLabel(state.code) },
        { label: `${state.code} codes`, value: String(state.districts.length) },
      ],
    }),
    size
  );
}
