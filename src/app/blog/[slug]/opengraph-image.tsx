import { ImageResponse } from "next/og";
import { getPostBySlug } from "@/data/posts";
import { renderSocialCard } from "@/lib/social-card";

export const alt = "RTO.codes guide preview card";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const MAX_LINE_LENGTH = 24;
const MAX_LINES = 3;

/** Break a headline into short lines; the card does not wrap text itself. */
function wrapTitle(title: string) {
  const lines: string[] = [];
  for (const word of title.split(/\s+/)) {
    const current = lines[lines.length - 1];
    if (current !== undefined && `${current} ${word}`.length <= MAX_LINE_LENGTH) {
      lines[lines.length - 1] = `${current} ${word}`;
    } else {
      lines.push(word);
    }
  }
  if (lines.length <= MAX_LINES) return lines;
  return [...lines.slice(0, MAX_LINES - 1), `${lines[MAX_LINES - 1]}…`];
}

function truncate(text: string, maxLength: number) {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, text.lastIndexOf(" ", maxLength - 1))}…`;
}

export default async function PostOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) return new ImageResponse(renderSocialCard(), size);

  return new ImageResponse(
    renderSocialCard({
      eyebrow: post.eyebrow,
      titleLines: wrapTitle(post.title),
      description: truncate(post.description, 100),
      chips: ["RTO.codes guide", post.readingTime],
      ...(post.stateCode ? { plateText: `${post.stateCode} 01 PK 1310` } : {}),
    }),
    size
  );
}
