import { ImageResponse } from "next/og";
import { getPlaceBySlug, getPlaceStates } from "@/lib/places";
import { renderSocialCard } from "@/lib/social-card";

export const alt = "Place RTO codes preview card";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function PlaceOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const place = getPlaceBySlug(slug);

  if (!place) return new ImageResponse(renderSocialCard(), size);

  const codes = place.entries.map(({ district }) => district.rtoCode);
  const states = getPlaceStates(place);

  return new ImageResponse(
    renderSocialCard({
      eyebrow: states.length === 1 ? states[0].name : "India vehicle registration",
      titleLines: [place.name, "RTO codes"],
      description: `${codes.length} registration codes are listed for ${place.name}.`,
      chips: codes.slice(0, 5),
      plateText: `${codes[0].replace(/-/g, " ")} PK 1310`,
      stats: [
        { label: "Codes", value: String(codes.length) },
        { label: states.length === 1 ? "State" : "States", value: states.length === 1 ? states[0].code : String(states.length) },
      ],
    }),
    size
  );
}
