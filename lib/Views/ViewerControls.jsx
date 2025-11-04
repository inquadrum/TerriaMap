import { action } from "mobx";
import { observer } from "mobx-react";
import SplitDirection from "terriajs-cesium/Source/Scene/SplitDirection";
import ViewerMode, { setViewerMode } from "terriajs/lib/Models/ViewerMode";
import { useTerria } from "./hooks/useTerria";

const controlButtonClass =
  "flex h-10 items-center rounded bg-black/70 px-3 text-sm font-medium text-white shadow-md transition hover:bg-black/80 focus:outline-none focus:ring-2 focus:ring-white/70 disabled:cursor-not-allowed disabled:bg-black/40 disabled:text-white/60";

const ViewerControls = observer(() => {
  const terria = useTerria();
  const mainViewer = terria?.mainViewer;
  if (!mainViewer) {
    return null;
  }

  let currentViewerMode = "2d";
  if (mainViewer.viewerMode === ViewerMode.Cesium) {
    currentViewerMode =
      mainViewer.viewerOptions && mainViewer.viewerOptions.useTerrain
        ? "3d"
        : "3dsmooth";
  }
  const storedPreferred3DMode = terria.getLocalProperty(
    "preferred3DViewerMode"
  );
  const preferred3DMode =
    storedPreferred3DMode === "3d" || storedPreferred3DMode === "3dsmooth"
      ? storedPreferred3DMode
      : mainViewer.viewerOptions && mainViewer.viewerOptions.useTerrain
      ? "3d"
      : "3dsmooth";

  const handleToggle = action((event) => {
    event?.stopPropagation();
    const nextViewerMode = currentViewerMode === "2d" ? preferred3DMode : "2d";
    setViewerMode(nextViewerMode, mainViewer);
    terria.setLocalProperty("viewermode", nextViewerMode);
    if (nextViewerMode !== "2d") {
      terria.setLocalProperty("preferred3DViewerMode", nextViewerMode);
    }
    terria.terrainSplitDirection = SplitDirection.NONE;
    terria.showSplitter = false;
    if (
      terria.currentViewer &&
      typeof terria.currentViewer.notifyRepaintRequired === "function"
    ) {
      terria.currentViewer.notifyRepaintRequired();
    }
  });

  const label =
    currentViewerMode === "2d"
      ? `Switch to 3D${preferred3DMode === "3d" ? " (Terrain)" : " (Smooth)"}`
      : "Switch to 2D";

  const handleTerrainToggle = action((event) => {
    event?.stopPropagation();
    if (currentViewerMode === "2d") {
      return;
    }
    const nextViewerMode = currentViewerMode === "3d" ? "3dsmooth" : "3d";
    setViewerMode(nextViewerMode, mainViewer);
    terria.setLocalProperty("viewermode", nextViewerMode);
    terria.setLocalProperty("preferred3DViewerMode", nextViewerMode);
    terria.terrainSplitDirection = SplitDirection.NONE;
    terria.showSplitter = false;
    if (
      terria.currentViewer &&
      typeof terria.currentViewer.notifyRepaintRequired === "function"
    ) {
      terria.currentViewer.notifyRepaintRequired();
    }
  });

  const terrainButtonLabel =
    currentViewerMode === "3d" ? "Disable Terrain" : "Enable Terrain";

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={handleToggle}
        className={controlButtonClass}
      >
        {label}
      </button>
      <button
        type="button"
        onClick={handleTerrainToggle}
        disabled={currentViewerMode === "2d"}
        className={controlButtonClass}
      >
        {terrainButtonLabel}
      </button>
    </div>
  );
});

export default ViewerControls;
