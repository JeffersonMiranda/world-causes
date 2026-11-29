import { easeCubicInOut } from "d3-ease";
import { select } from "d3-selection";
import "d3-transition";
import {
  type D3ZoomEvent,
  zoom,
  zoomIdentity,
  type ZoomTransform,
} from "d3-zoom";
import { onMounted, onUnmounted, type Ref, ref, watch } from "vue";
import {
  type CountryFeature,
  detectUserRegion,
  MAP_HEIGHT,
  MAP_WIDTH,
  projectGeoPoint,
  REGION_PRESETS,
  type RegionPreset,
} from "../utils/mapGeometry";

export type TouchSensitivityPreset = "low" | "medium" | "high";

const TOUCH_SENSITIVITY_STORAGE_KEY = "world-causes:touch-sensitivity";

const TOUCH_PRESET_CONFIG: Record<
  TouchSensitivityPreset,
  { extraPan: number; inertiaBoost: number; friction: number }
> = {
  low: { extraPan: 0, inertiaBoost: 8, friction: 0.88 },
  medium: { extraPan: 0.25, inertiaBoost: 12, friction: 0.9 },
  high: { extraPan: 0.55, inertiaBoost: 15, friction: 0.91 },
};

function loadSavedTouchSensitivity(): TouchSensitivityPreset {
  try {
    const saved = window.localStorage.getItem(TOUCH_SENSITIVITY_STORAGE_KEY);
    if (saved === "low" || saved === "medium" || saved === "high") {
      return saved;
    }
  } catch {
    // Fallback silencioso em modo privado/restrito
  }
  return "low";
}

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
  const touchSensitivity = ref<TouchSensitivityPreset>(
    loadSavedTouchSensitivity(),
  );

  watch(touchSensitivity, (nextPreset) => {
    try {
      window.localStorage.setItem(TOUCH_SENSITIVITY_STORAGE_KEY, nextPreset);
    } catch {
      // Ignora falhas de storage
    }
  });

  let pendingTransform: ZoomTransform | null = null;
  let rafTransformId: number | null = null;
  let inertiaRafId: number | null = null;

  let prevTouchX: number | null = null;
  let prevTouchY: number | null = null;
  let prevTouchTime = 0;
  let velocityX = 0;
  let velocityY = 0;
  let prevTransformX = 0;
  let prevTransformY = 0;
  let prevTransformK = 1;
  let isApplyingBoost = false;

  function stopInertia() {
    if (inertiaRafId !== null) {
      cancelAnimationFrame(inertiaRafId);
      inertiaRafId = null;
    }
  }

  function scheduleTransformRender(transform: ZoomTransform) {
    pendingTransform = transform;
    if (rafTransformId !== null) return;

    rafTransformId = requestAnimationFrame(() => {
      rafTransformId = null;
      const t = pendingTransform;
      if (!t) return;

      if (mapGroupRef.value) {
        mapGroupRef.value.setAttribute("transform", t.toString());
      }

      if (svgRef.value && Math.abs(t.k - prevTransformK) > 0.001) {
        const labelScale = (1 / t.k ** 0.72).toFixed(3);
        svgRef.value.style.setProperty("--label-scale", labelScale);
      }
    });
  }

  const zoomBehavior = zoom<SVGSVGElement, unknown>()
    .scaleExtent([1, 5])
    .clickDistance(6)
    .filter((event: Event) => {
      if (event.type === "dblclick") return false;
      if ("button" in event && (event as MouseEvent).button !== 0) {
        return false;
      }
      return true;
    })
    .translateExtent([
      [-MAP_WIDTH * 0.55, -MAP_HEIGHT * 0.25],
      [MAP_WIDTH * 1.55, MAP_HEIGHT * 1.3],
    ])
    .on("start", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
      stopInertia();
      prevTransformX = event.transform.x;
      prevTransformY = event.transform.y;
      prevTransformK = event.transform.k;
      velocityX = 0;
      velocityY = 0;

      const src = event.sourceEvent as TouchEvent | undefined;
      if (src?.touches?.length === 1 && src.touches[0]) {
        prevTouchX = src.touches[0].clientX;
        prevTouchY = src.touches[0].clientY;
        prevTouchTime = performance.now();
      } else {
        prevTouchX = null;
        prevTouchY = null;
      }
    })
    .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
      const { x, y, k } = event.transform;

      if (currentZoomK.value !== k) {
        currentZoomK.value = k;
      }

      const shouldShowLabels = k >= 2.25;
      if (showSemanticLabels.value !== shouldShowLabels) {
        showSemanticLabels.value = shouldShowLabels;
      }

      scheduleTransformRender(event.transform);

      if (event.sourceEvent && !isApplyingBoost) {
        if (!isPanning.value) {
          isPanning.value = true;
          onClearHover();
        }
        if (activeRegionId.value !== "") {
          activeRegionId.value = "";
        }

        const src = event.sourceEvent as TouchEvent;
        if (
          isMobile.value &&
          src.touches?.length === 1 &&
          src.touches[0] &&
          Math.abs(k - prevTransformK) < 0.0001 &&
          svgRef.value
        ) {
          const preset = TOUCH_PRESET_CONFIG[touchSensitivity.value];
          const touch = src.touches[0];
          const now = performance.now();
          if (prevTouchX !== null && prevTouchY !== null) {
            const dxScreen = touch.clientX - prevTouchX;
            const dyScreen = touch.clientY - prevTouchY;
            const dt = Math.max(8, now - prevTouchTime);

            const stepDx = x - prevTransformX;
            const stepDy = y - prevTransformY;

            const vx = (stepDx * (1 + preset.extraPan)) / dt;
            const vy = (stepDy * (1 + preset.extraPan)) / dt;
            velocityX = velocityX * 0.5 + vx * 0.5;
            velocityY = velocityY * 0.5 + vy * 0.5;

            if (
              preset.extraPan > 0 &&
              (Math.abs(dxScreen) > 0.2 || Math.abs(dyScreen) > 0.2)
            ) {
              isApplyingBoost = true;
              zoomBehavior.translateBy(
                select(svgRef.value),
                (stepDx * preset.extraPan) / k,
                (stepDy * preset.extraPan) / k,
              );
              isApplyingBoost = false;
            }
          }
          prevTouchX = touch.clientX;
          prevTouchY = touch.clientY;
          prevTouchTime = now;
        }
      }

      prevTransformX = event.transform.x;
      prevTransformY = event.transform.y;
      prevTransformK = event.transform.k;
    })
    .on("end", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
      prevTouchX = null;
      prevTouchY = null;

      const preset = TOUCH_PRESET_CONFIG[touchSensitivity.value];
      const speed = Math.hypot(velocityX, velocityY);
      if (isMobile.value && event.sourceEvent && speed > 0.22 && svgRef.value) {
        const selection = select(svgRef.value);
        let vx = velocityX * preset.inertiaBoost;
        let vy = velocityY * preset.inertiaBoost;

        const stepInertia = () => {
          vx *= preset.friction;
          vy *= preset.friction;

          if (Math.hypot(vx, vy) < 0.35) {
            inertiaRafId = null;
            isPanning.value = false;
            return;
          }

          isApplyingBoost = true;
          zoomBehavior.translateBy(
            selection,
            vx / currentZoomK.value,
            vy / currentZoomK.value,
          );
          isApplyingBoost = false;
          inertiaRafId = requestAnimationFrame(stepInertia);
        };

        inertiaRafId = requestAnimationFrame(stepInertia);
      } else {
        isPanning.value = false;
      }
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
    stopInertia();
    select(svgRef.value)
      .interrupt()
      .transition()
      .duration(520)
      .ease(easeCubicInOut)
      .call(zoomBehavior.transform, transform);
  }

  function zoomByFactor(factor: number) {
    if (!svgRef.value) return;
    stopInertia();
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
    stopInertia();
    if (rafTransformId !== null) {
      cancelAnimationFrame(rafTransformId);
    }
    window.removeEventListener("resize", handleResize);
    window.removeEventListener("keydown", handleKeyDown);
  });

  return {
    activeRegionId,
    isPanning,
    isMobile,
    showSemanticLabels,
    touchSensitivity,
    zoomByFactor,
    resetToDefaultRegion,
    focusRegion,
    focusCountry,
  };
}
