import { ImageResponse } from "next/og";
import { renderSocialCard } from "@/lib/social-card";
import { getStateBySlug, getStateChipLabel } from "@/lib/state-content";

export const alt = "State RTO codes preview card";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function StateOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const state = getStateBySlug(slug);

  if (!state) return new ImageResponse(renderSocialCard(), size);

  const first = state.districts[0];
  const last = state.districts[state.districts.length - 1];

  return new ImageResponse(
    renderSocialCard({
      eyebrow: "India vehicle registration",
      titleLines: [state.name, "RTO codes"],
      description:
        state.districts.length > 1
          ? `All ${state.districts.length} registration codes for ${state.name}, from ${first.rtoCode} to ${last.rtoCode}.`
          : `The ${first.rtoCode} registration code for ${state.name}.`,
      chips: state.districts.slice(0, 6).map((entry) => entry.rtoCode),
      plateText: `${first.rtoCode.replace(/-/g, " ")} PK 1310`,
      stats: [
        { label: "State prefix", value: getStateChipLabel(state.code) },
        { label: "Codes listed", value: String(state.districts.length) },
      ],
    }),
    size
  );
}
