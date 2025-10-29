import { action } from "mobx";
import { observer } from "mobx-react";
import PropTypes from "prop-types";
import Tween from "@tweenjs/tween.js";
import Cartesian3 from "terriajs-cesium/Source/Core/Cartesian3";
import CesiumMath from "terriajs-cesium/Source/Core/Math";
import Ellipsoid from "terriajs-cesium/Source/Core/Ellipsoid";
import IntersectionTests from "terriajs-cesium/Source/Core/IntersectionTests";
import Ray from "terriajs-cesium/Source/Core/Ray";
import isDefined from "terriajs/lib/Core/isDefined";
import Icon, { GLYPHS } from "terriajs/lib/Styled/Icon";

const baseButtonClass =
  "flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition focus:outline-none focus:ring-2 focus:ring-white/70 hover:bg-white/20 disabled:cursor-not-allowed disabled:bg-white/5 disabled:text-white/40";

const flyToPosition = (scene, position, durationMilliseconds = 200) => {
  const camera = scene.camera;
  const startPosition = Cartesian3.clone(camera.position, new Cartesian3());
  const endPosition = position;
  const controller = scene.screenSpaceCameraController;

  if (!controller) {
    return;
  }

  controller.enableInputs = false;

  try {
    scene.tweens.add({
      duration: durationMilliseconds / 1000,
      easingFunction: Tween.Easing.Sinusoidal.InOut,
      startObject: { time: 0 },
      stopObject: { time: 1 },
      update(value) {
        if (scene.isDestroyed()) {
          return;
        }
        camera.position.x = CesiumMath.lerp(
          startPosition.x,
          endPosition.x,
          value.time
        );
        camera.position.y = CesiumMath.lerp(
          startPosition.y,
          endPosition.y,
          value.time
        );
        camera.position.z = CesiumMath.lerp(
          startPosition.z,
          endPosition.z,
          value.time
        );
      },
      complete() {
        if (
          typeof controller.isDestroyed === "function" &&
          controller.isDestroyed()
        ) {
          return;
        }
        controller.enableInputs = true;
      },
      cancel() {
        if (
          typeof controller.isDestroyed === "function" &&
          controller.isDestroyed()
        ) {
          return;
        }
        controller.enableInputs = true;
      }
    });
  } catch (error) {
    controller.enableInputs = true;
    console.error("Failed to animate camera:", error);
  }
};

const getCameraFocus = (scene) => {
  const ray = new Ray(scene.camera.positionWC, scene.camera.directionWC);
  const intersections = IntersectionTests.rayEllipsoid(ray, Ellipsoid.WGS84);
  if (isDefined(intersections)) {
    return Ray.getPoint(ray, intersections.start);
  }
  return IntersectionTests.grazingAltitudeLocation(ray, Ellipsoid.WGS84);
};

const ZoomControl = observer(({ terria }) => {
  const handleZoomIn = action(() => {
    if (!terria) {
      return;
    }
    if (isDefined(terria.leaflet)) {
      terria.leaflet.map.zoomIn(1);
    }

    if (isDefined(terria.cesium)) {
      const scene = terria.cesium.scene;
      const camera = scene.camera;
      const focus = getCameraFocus(scene);
      const scratch = new Cartesian3();
      const direction = Cartesian3.subtract(focus, camera.position, scratch);
      const movementVector = Cartesian3.multiplyByScalar(
        direction,
        2.0 / 3.0,
        scratch
      );
      const endPosition = Cartesian3.add(
        camera.position,
        movementVector,
        new Cartesian3()
      );
      flyToPosition(scene, endPosition);
    }

    terria.currentViewer?.notifyRepaintRequired?.();
  });

  const handleZoomOut = action(() => {
    if (!terria) {
      return;
    }
    if (isDefined(terria.leaflet)) {
      terria.leaflet.map.zoomOut(1);
    }

    if (isDefined(terria.cesium)) {
      const scene = terria.cesium.scene;
      const camera = scene.camera;
      const focus = getCameraFocus(scene);
      const scratch = new Cartesian3();
      const direction = Cartesian3.subtract(focus, camera.position, scratch);
      const movementVector = Cartesian3.multiplyByScalar(
        direction,
        -2.0,
        scratch
      );
      const endPosition = Cartesian3.add(
        camera.position,
        movementVector,
        new Cartesian3()
      );
      flyToPosition(scene, endPosition);
    }

    terria.currentViewer?.notifyRepaintRequired?.();
  });

  const handleZoomReset = action(() => {
    if (!terria) {
      return;
    }
    if (terria.currentViewer?.zoomTo && terria.mainViewer?.homeCamera) {
      terria.currentViewer.zoomTo(terria.mainViewer.homeCamera, 1.5);
      terria.currentViewer?.notifyRepaintRequired?.();
    }
  });

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className={baseButtonClass}
        onClick={handleZoomIn}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <Icon
          glyph={GLYPHS.zoomIn}
          className="h-4 w-4"
          style={{ fill: "white" }}
        />
      </button>
      <button
        type="button"
        className={baseButtonClass}
        onClick={handleZoomReset}
        aria-label="Reset zoom"
        title="Reset zoom"
      >
        <Icon
          glyph={GLYPHS.zoomReset}
          className="h-4 w-4"
          style={{ fill: "white" }}
        />
      </button>
      <button
        type="button"
        className={baseButtonClass}
        onClick={handleZoomOut}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <Icon
          glyph={GLYPHS.zoomOut}
          className="h-4 w-4"
          style={{ fill: "white" }}
        />
      </button>
    </div>
  );
});

ZoomControl.propTypes = {
  terria: PropTypes.object.isRequired
};

const CompareControl = observer(({ terria }) => {
  if (!terria) {
    return null;
  }

  const canShowSplitter = !!terria.currentViewer?.canShowSplitter;
  const isActive = !!terria.showSplitter;

  const handleToggle = action(() => {
    if (!terria?.currentViewer?.canShowSplitter) {
      return;
    }
    terria.showSplitter = !terria.showSplitter;
    terria.currentViewer?.notifyRepaintRequired?.();
  });

  return (
    <button
      type="button"
      className={`${baseButtonClass} ${
        isActive ? "bg-white/25 hover:bg-white/25" : ""
      }`}
      onClick={handleToggle}
      disabled={!canShowSplitter}
      aria-label={isActive ? "Disable compare view" : "Enable compare view"}
      aria-pressed={isActive}
      title="Compare views"
    >
      <Icon
        glyph={isActive ? GLYPHS.splitterOn : GLYPHS.compare}
        className="h-4 w-4"
        style={{ fill: "white" }}
      />
    </button>
  );
});

CompareControl.propTypes = {
  terria: PropTypes.object.isRequired
};

const NavigationBar = ({ terria }) => {
  if (!terria) {
    return null;
  }

  return (
    <nav className="flex w-10 flex-col items-center gap-3 rounded-3xl border border-white/20 bg-black/70 p-2 text-white shadow-lg backdrop-blur-sm">
      <CompareControl terria={terria} />
      <ZoomControl terria={terria} />
    </nav>
  );
};

NavigationBar.propTypes = {
  terria: PropTypes.object.isRequired
};

export default observer(NavigationBar);
