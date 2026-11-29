import { easeCubicInOut } from "d3-ease";
import { select } from "d3-selection";
import "d3-transition";
import { type D3ZoomEvent, zoom, zoomIdentity } from "d3-zoom";
import { onMounted, onUnmounted, type Ref, ref } from "vue";
import {
  type CountryFeature,
  detectUserRegion,
  MAP_HEIGHT,
  MAP_WIDTH,
  projectGeoPoint,
  REGION_PRESETS,
  type RegionPreset,
} from "../utils/mapGeometry";

interface UseMapViewportOptions {
  svgRef: Ref<SVGSVGElement | null>;
  mapGroupRef: Ref<SVGGElement | null>;
  onClearHover: () => void;
  onEscapeKey: () => void;
}

export function useMapViewport({
  svgRef,
  mapGroupRef,
  onClearHover,
  onEscapeKey,
}: UseMapViewportOptions) {
  const activeRegionId = ref<string>("world");
  const isPanning = ref(false);
  const isMobile = ref(false);
  const currentZoomK = ref(1);
  const showSemanticLabels = ref(false);

  const zoomBehavior = zoom<SVGSVGElement, unknown>()
    .scaleExtent([1, 5])
    .clickDistance(8)
    .filter((event: Event) => {
      if (event.type === "dblclick") return false;
      if (isMobile.value) return true;
      return currentZoomK.value > 1.02;
    })
    .translateExtent([
      [-MAP_WIDTH * 0.45, -MAP_HEIGHT * 0.25],
      [MAP_WIDTH * 1.45, MAP_HEIGHT * 1.25],
    ])
    .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
      currentZoomK.value = event.transform.k;

      if (mapGroupRef.value) {
        mapGroupRef.value.setAttribute("transform", event.transform.toString());
      }

      if (svgRef.value) {
        const labelScale = (1 / event.transform.k ** 0.55).toFixed(3);
        svgRef.value.style.setProperty("--label-scale", labelScale);
      }

      const shouldShowLabels = event.transform.k >= 2.1;
      if (showSemanticLabels.value !== shouldShowLabels) {
        showSemanticLabels.value = shouldShowLabels;
      }

      if (event.sourceEvent) {
        isPanning.value = true;
        onClearHover();
        activeRegionId.value = "";
      }
    })
    .on("end", () => {
      isPanning.value = false;
    });

  function computeRegionTransform(region: RegionPreset) {
    const scale = isMobile.value ? region.mobileScale : region.desktopScale;
    if (region.id === "world" && !isMobile.value) {
      return zoomIdentity;
    }
    const [px, py] = projectGeoPoint(region.center);
    const tx = MAP_WIDTH / 2 - scale * px;
    const ty = MAP_HEIGHT / 2 - scale * py;
    return zoomIdentity.translate(tx, ty).scale(scale);
  }

  function getDefaultRegion(): RegionPreset {
    return isMobile.value
      ? detectUserRegion()
      : (REGION_PRESETS[0] as RegionPreset);
  }

  function animateTransform(transform: ReturnType<typeof zoomIdentity.scale>) {
    if (!svgRef.value) return;
    select(svgRef.value)
      .interrupt()
      .transition()
      .duration(600)
      .ease(easeCubicInOut)
      .call(zoomBehavior.transform, transform);
  }

  function zoomByFactor(factor: number) {
    if (!svgRef.value) return;
    activeRegionId.value = "";
    select(svgRef.value)
      .interrupt()
      .transition()
      .duration(260)
      .ease(easeCubicInOut)
      .call(zoomBehavior.scaleBy, factor);
  }

  function resetToDefaultRegion() {
    const defaultRegion = getDefaultRegion();
    activeRegionId.value = defaultRegion.id;
    animateTransform(computeRegionTransform(defaultRegion));
  }

  function focusRegion(region: RegionPreset) {
    activeRegionId.value = region.id;
    animateTransform(computeRegionTransform(region));
  }

  function focusCountry(country: CountryFeature) {
    const [[x0, y0], [x1, y1]] = country.bounds;
    const dx = Math.max(x1 - x0, 24);
    const dy = Math.max(y1 - y0, 24);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;

    // No mobile com preserveAspectRatio="slice", a largura útil visível é menor que MAP_WIDTH
    const visibleWidthRatio =
      isMobile.value && window.innerHeight > 0
        ? Math.min(
            1,
            window.innerWidth / window.innerHeight / (MAP_WIDTH / MAP_HEIGHT),
          )
        : 1;

    const effectiveMapWidth = MAP_WIDTH * visibleWidthRatio;
    const targetCoverage = isMobile.value ? 0.34 : 0.35;

    const scale = Math.min(
      4.5,
      Math.max(
        1.8,
        targetCoverage / Math.max(dx / effectiveMapWidth, dy / MAP_HEIGHT),
      ),
    );

    const targetX = isMobile.value ? MAP_WIDTH * 0.5 : MAP_WIDTH * 0.4;
    const targetY = isMobile.value ? MAP_HEIGHT * 0.32 : MAP_HEIGHT * 0.5;

    activeRegionId.value = "";
    animateTransform(
      zoomIdentity
        .translate(targetX - scale * cx, targetY - scale * cy)
        .scale(scale),
    );
  }

  function handleResize() {
    const wasMobile = isMobile.value;
    isMobile.value = window.innerWidth < 768;
    if (wasMobile !== isMobile.value && svgRef.value) {
      resetToDefaultRegion();
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      onEscapeKey();
    }
  }

  onMounted(() => {
    isMobile.value = window.innerWidth < 768;
    window.addEventListener("resize", handleResize);
    window.addEventListener("keydown", handleKeyDown);

    if (svgRef.value) {
      const selection = select(svgRef.value);
      selection.call(zoomBehavior);

      const initialRegion = getDefaultRegion();
      activeRegionId.value = initialRegion.id;
      selection.call(
        zoomBehavior.transform,
        computeRegionTransform(initialRegion),
      );
    }
  });

  onUnmounted(() => {
    window.removeEventListener("resize", handleResize);
    window.removeEventListener("keydown", handleKeyDown);
  });

  return {
    activeRegionId,
    isPanning,
    isMobile,
    showSemanticLabels,
    zoomByFactor,
    resetToDefaultRegion,
    focusRegion,
    focusCountry,
  };
}
