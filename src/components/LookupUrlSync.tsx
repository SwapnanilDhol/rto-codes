"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { notifyLookupUrlChanged } from "@/lib/lookup-url";

/**
 * Tells the lookup when the router itself changes the query string, for
 * example clicking "Lookup" in the nav while a state is open. Renders nothing;
 * it must sit inside <Suspense> because useSearchParams opts out of prerendering.
 */
export default function LookupUrlSync() {
  const searchParams = useSearchParams();

  useEffect(() => {
    notifyLookupUrlChanged();
  }, [searchParams]);

  return null;
}
