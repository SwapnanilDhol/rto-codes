"use client";

import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { GeoJSON, MapContainer, useMap } from "react-leaflet";
import L, { Layer, LeafletMouseEvent } from "leaflet";
import "leaflet/dist/leaflet.css";
import { RTOFeature, RTOGeoJSON } from "@/types/rto";
import { indiaStatesGeoJSON } from "@/data/loader";

interface RTOMapProps {
  data?: RTOGeoJSON;
  onRTOHover?: (
    rto: RTOFeature | null,
    pointer?: { x: number; y: number }
  ) => void;
  onRTOClick?: (rto: RTOFeature | null) => void;
  onRTOSelect?: (rto: RTOFeature | null) => void;
  selectedRTO?: RTOFeature | null;
  theme?: "dark" | "light";
  detailLevel?: "state" | "district";
}

const INDIA_BOUNDS: L.LatLngBoundsLiteral = [
  [6.0, 68.0],
  [37.0, 97.0],
];

// Zoom ceilings when fitting a selection. The map is vector-only, so these just
// stop tiny territories (Chandigarh, Lakshadweep) from filling the whole pane.
const FIT_MAX_ZOOM = { state: 8, district: 10 } as const;

function getBoundsFromFeature(feature: RTOFeature): L.LatLngBounds | null {
  // Covers every ring of every polygon, so multi-part states (Tamil Nadu,
  // Gujarat, the island territories) frame as a whole rather than one islet.
  const bounds = L.geoJSON(feature as Parameters<typeof L.geoJSON>[0]).getBounds();
  return bounds.isValid() ? bounds : null;
}

function MapController({
  selectedRTO,
  detailLevel,
}: {
  selectedRTO?: RTOFeature | null;
  detailLevel: "state" | "district";
}) {
  const map = useMap();
  const hasFittedInitialBounds = useRef(false);

  // Leaflet silently drops any view change requested while a zoom animation is
  // in flight, which left a newly selected state highlighted but not framed.
  // Track the animation and replay the latest request when it ends.
  const isZoomAnimating = useRef(false);
  const pendingFit = useRef<(() => void) | null>(null);

  useEffect(() => {
    const handleZoomAnim = () => {
      isZoomAnimating.current = true;
    };
    const handleZoomEnd = () => {
      isZoomAnimating.current = false;
      const fit = pendingFit.current;
      pendingFit.current = null;
      fit?.();
    };

    map.on("zoomanim", handleZoomAnim);
    map.on("zoomend", handleZoomEnd);
    return () => {
      map.off("zoomanim", handleZoomAnim);
      map.off("zoomend", handleZoomEnd);
    };
  }, [map]);

  useEffect(() => {
    // No selection means the overview: all of India.
    const bounds = selectedRTO ? getBoundsFromFeature(selectedRTO) : L.latLngBounds(INDIA_BOUNDS);
    if (!bounds) return;

    // The first fit, on load, should not animate from the placeholder view.
    const isInitialFit = !hasFittedInitialBounds.current;
    hasFittedInitialBounds.current = true;

    const fit = () => {
      map.stop();
      map.fitBounds(bounds, {
        padding: selectedRTO ? [48, 48] : [4, 4],
        maxZoom: selectedRTO ? FIT_MAX_ZOOM[detailLevel] : undefined,
        ...(isInitialFit ? { animate: false } : {}),
      });
    };

    if (isZoomAnimating.current) {
      pendingFit.current = fit;
    } else {
      fit();
    }
  }, [detailLevel, map, selectedRTO]);

  return null;
}

function RTOMap({
  data = indiaStatesGeoJSON,
  onRTOHover,
  onRTOClick,
  onRTOSelect,
  selectedRTO,
  theme = "dark",
  detailLevel = "state",
}: RTOMapProps) {
  const geoJsonRef = useRef<L.GeoJSON | null>(null);
  const selectedFeatureIdRef = useRef<string | null>(selectedRTO?.properties.id ?? null);

  // There is no raster basemap: the page background is the sea and these fills
  // are the land, so base fills are opaque.
  const featureStyle = useMemo(() => {
    const isDistrict = detailLevel === "district";

    return theme === "dark"
      ? {
          backdrop: {
            color: "#1e293b",
            weight: 1,
            opacity: 1,
            fillColor: "#0a1324",
            fillOpacity: 1,
          },
          base: {
            color: isDistrict ? "#64748b" : "#3f4d66",
            weight: isDistrict ? 1.25 : 1,
            opacity: 1,
            fillColor: isDistrict ? "#16233d" : "#101b31",
            fillOpacity: 1,
          },
          hover: {
            color: "#93c5fd",
            weight: isDistrict ? 1.8 : 1.4,
            opacity: 1,
            fillColor: "#1b2d55",
            fillOpacity: 1,
          },
          selected: {
            color: "#dbeafe",
            weight: isDistrict ? 2.2 : 1.8,
            opacity: 1,
            fillColor: "#1e3f8f",
            fillOpacity: 1,
          },
        }
      : {
          backdrop: {
            color: "#cbd5e1",
            weight: 1,
            opacity: 1,
            fillColor: "#f1f5f9",
            fillOpacity: 1,
          },
          base: {
            color: isDistrict ? "#64748b" : "#94a3b8",
            weight: isDistrict ? 1.5 : 1,
            opacity: 1,
            fillColor: "#ffffff",
            fillOpacity: 1,
          },
          hover: {
            color: "#2563eb",
            weight: isDistrict ? 2 : 1.4,
            opacity: 1,
            fillColor: "#dbeafe",
            fillOpacity: 1,
          },
          selected: {
            color: "#1e3a8a",
            weight: isDistrict ? 2.4 : 1.8,
            opacity: 1,
            fillColor: "#93c5fd",
            fillOpacity: 1,
          },
        };
  }, [detailLevel, theme]);

  const getFeatureStyle = useCallback(
    (isHovered = false, isSelected = false) => {
      if (isSelected) return featureStyle.selected;
      if (isHovered) return featureStyle.hover;
      return featureStyle.base;
    },
    [featureStyle]
  );

  const isFeatureSelected = (feature: RTOFeature) =>
    selectedFeatureIdRef.current === feature.properties.id;

  useEffect(() => {
    selectedFeatureIdRef.current = selectedRTO?.properties.id ?? null;
  }, [selectedRTO]);

  useEffect(() => {
    const layerGroup = geoJsonRef.current;
    if (!layerGroup) return;

    layerGroup.eachLayer((layer) => {
      const feature = (layer as Layer & { feature?: RTOFeature }).feature;
      if (!feature) return;

      const path = layer as L.Path;
      const selected = isFeatureSelected(feature);
      path.setStyle(getFeatureStyle(false, selected));

      if (selected) {
        path.bringToFront();
      }
    });
  }, [selectedRTO, getFeatureStyle]);

  const onEachFeature = (feature: RTOFeature, layer: Layer) => {
    const path = layer as L.Path;
    const isSelected = isFeatureSelected(feature);
    path.setStyle(getFeatureStyle(false, isSelected));
    if ("options" in path) {
      path.options.className = "cursor-pointer";
    }

    const updateHover = (event: LeafletMouseEvent) => {
      const selected = isFeatureSelected(feature);
      path.setStyle(getFeatureStyle(true, selected));
      path.bringToFront();
      onRTOHover?.(feature, {
        x: event.originalEvent.clientX,
        y: event.originalEvent.clientY,
      });
    };

    layer.on({
      mouseover: updateHover,
      mousemove: updateHover,
      mouseout: () => {
        const selected = isFeatureSelected(feature);
        path.setStyle(getFeatureStyle(false, selected));
        onRTOHover?.(null, undefined);
      },
      click: (event) => {
        L.DomEvent.stopPropagation(event);
        onRTOClick?.(feature);
        onRTOSelect?.(feature);
      },
    });
  };

  return (
    <MapContainer
      className="h-full w-full"
      zoom={5}
      center={[22.5, 79]}
      minZoom={3}
      maxZoom={11}
      zoomSnap={0.25}
      scrollWheelZoom
      zoomControl
      maxBounds={INDIA_BOUNDS}
      maxBoundsViscosity={1}
      style={{ minHeight: "100%", minWidth: "100%" }}
    >
      <MapController selectedRTO={selectedRTO} detailLevel={detailLevel} />
      {detailLevel === "district" ? (
        // Keeps the rest of India visible behind a state's district layer.
        <GeoJSON
          key={`backdrop-${theme}`}
          data={indiaStatesGeoJSON}
          interactive={false}
          style={featureStyle.backdrop}
        />
      ) : null}
      <GeoJSON
        ref={geoJsonRef}
        key={`${theme}-${detailLevel}`}
        data={data}
        style={(feature) => {
          const currentFeature = feature as RTOFeature;
          const isSelected = isFeatureSelected(currentFeature);
          return getFeatureStyle(false, isSelected);
        }}
        onEachFeature={onEachFeature}
      />
    </MapContainer>
  );
}

export default memo(RTOMap);
