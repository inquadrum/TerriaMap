import L from "leaflet";
import { autorun, runInAction } from "mobx";
import { observer } from "mobx-react";
import PropTypes from "prop-types";
import { useCallback, useEffect, useMemo, useState } from "react";
import Cartesian2 from "terriajs-cesium/Source/Core/Cartesian2";
import EllipsoidGeodesic from "terriajs-cesium/Source/Core/EllipsoidGeodesic";
import isDefined from "terriajs/lib/Core/isDefined";
import Terria from "terriajs/lib/Models/Terria";

const distances = [
  1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000,
  20000, 30000, 50000, 100000, 200000, 300000, 500000, 1000000, 2000000,
  3000000, 5000000, 10000000, 20000000, 30000000, 50000000
];

const DistanceLegendComponent = ({
  terria,
  scale = 1,
  isPrintMode = false
}) => {
  const [distanceLabel, setDistanceLabel] = useState();
  const [barWidth, setBarWidth] = useState(0);
  const geodesic = useMemo(() => new EllipsoidGeodesic(), []);

  const updateDistanceLegendCesium = useCallback(
    (scene) => {
      const { canvas, camera, globe } = scene;
      const width = canvas?.clientWidth ?? 0;
      const height = canvas?.clientHeight ?? 0;

      if (!width || !height) {
        setBarWidth(0);
        setDistanceLabel(undefined);
        return;
      }

      const leftRay = camera.getPickRay(
        new Cartesian2(Math.floor(width / 2), Math.max(height - 1, 0))
      );
      const rightRay = camera.getPickRay(
        new Cartesian2(Math.floor(width / 2) + 1, Math.max(height - 1, 0))
      );

      if (!isDefined(leftRay) || !isDefined(rightRay)) {
        setBarWidth(0);
        setDistanceLabel(undefined);
        return;
      }

      const leftPosition = globe.pick(leftRay, scene);
      const rightPosition = globe.pick(rightRay, scene);

      if (!isDefined(leftPosition) || !isDefined(rightPosition)) {
        setBarWidth(0);
        setDistanceLabel(undefined);
        return;
      }

      const leftCartographic =
        globe.ellipsoid.cartesianToCartographic(leftPosition);
      const rightCartographic =
        globe.ellipsoid.cartesianToCartographic(rightPosition);

      geodesic.setEndPoints(leftCartographic, rightCartographic);
      const pixelDistance = geodesic.surfaceDistance;

      runInAction(() => {
        if (terria?.mainViewer) {
          terria.mainViewer.scale = pixelDistance;
        }
      });

      const maxBarWidth = 100;
      let distance;
      for (let i = distances.length - 1; !isDefined(distance) && i >= 0; i--) {
        if (distances[i] / pixelDistance < maxBarWidth) {
          distance = distances[i];
        }
      }

      if (!isDefined(distance)) {
        setBarWidth(0);
        setDistanceLabel(undefined);
        return;
      }

      const barPixels = Math.max(
        1,
        Math.round((distance / pixelDistance) * scale)
      );
      setBarWidth(barPixels);
      setDistanceLabel(
        distance >= 1000 ? `${distance / 1000} km` : `${distance} m`
      );
    },
    [geodesic, scale, terria]
  );

  const updateDistanceLegendLeaflet = useCallback(
    (map) => {
      const size = map.getSize();
      if (!size || size.y <= 0) {
        setBarWidth(0);
        setDistanceLabel(undefined);
        return;
      }

      const halfHeight = size.y / 2;
      const maxPixelWidth = 100;
      const left = map.containerPointToLatLng([0, halfHeight]);
      const right = map.containerPointToLatLng([maxPixelWidth, halfHeight]);
      const maxMeters = left.distanceTo(right);

      if (!isFinite(maxMeters) || maxMeters <= 0) {
        setBarWidth(0);
        setDistanceLabel(undefined);
        return;
      }

      runInAction(() => {
        if (terria?.mainViewer) {
          terria.mainViewer.scale = maxMeters / 100;
        }
      });

      // @ts-expect-error Accessing private method
      const meters = L.control.scale()._getRoundNum(maxMeters);
      const label = meters < 1000 ? `${meters} m` : `${meters / 1000} km`;
      setBarWidth(
        Math.max(1, Math.round((meters / maxMeters) * maxPixelWidth * scale))
      );
      setDistanceLabel(label);
    },
    [scale, terria]
  );

  useEffect(() => {
    if (!terria) {
      setBarWidth(0);
      setDistanceLabel(undefined);
      return undefined;
    }

    let cleanup;

    const disposer = autorun(() => {
      const cesium = terria.cesium;
      const leaflet = terria.leaflet;

      if (cleanup) {
        cleanup();
        cleanup = undefined;
      }

      if (isDefined(cesium)) {
        const { scene } = cesium;
        updateDistanceLegendCesium(scene);
        if (isPrintMode) {
          return;
        }
        const remove = scene.postRender.addEventListener(() =>
          updateDistanceLegendCesium(scene)
        );
        cleanup = () => {
          if (remove) {
            remove();
          }
        };
        return;
      }

      if (isDefined(leaflet)) {
        const map = leaflet.map;
        const update = () => updateDistanceLegendLeaflet(map);
        update();
        if (isPrintMode) {
          return;
        }
        map.on("zoomend", update);
        map.on("moveend", update);
        cleanup = () => {
          map.off("zoomend", update);
          map.off("moveend", update);
        };
        return;
      }

      setBarWidth(0);
      setDistanceLabel(undefined);
    });

    return () => {
      if (cleanup) {
        cleanup();
      }
      disposer();
    };
  }, [
    terria,
    scale,
    isPrintMode,
    updateDistanceLegendCesium,
    updateDistanceLegendLeaflet
  ]);

  if (!distanceLabel || barWidth <= 0) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-1 rounded-md border border-white/20 bg-black/70 px-3 py-2 text-white shadow-lg backdrop-blur-sm">
      <span className="font-mono text-xs text-white/80">{distanceLabel}</span>
      <div
        style={{ width: `${barWidth}px` }}
        className="h-0.5 rounded bg-linear-to-r from-white/80 via-white to-white/80 transition-all duration-200"
      />
    </div>
  );
};

DistanceLegendComponent.propTypes = {
  terria: PropTypes.instanceOf(Terria).isRequired,
  scale: PropTypes.number,
  isPrintMode: PropTypes.bool
};

export const DistanceLegend = observer(DistanceLegendComponent);

export default DistanceLegend;
