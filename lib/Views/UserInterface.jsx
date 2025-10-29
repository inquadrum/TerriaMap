import { action } from "mobx";
import { observer } from "mobx-react";
import PropTypes from "prop-types";
import combine from "terriajs-cesium/Source/Core/combine";
import SplitDirection from "terriajs-cesium/Source/Scene/SplitDirection";
import { ContextProviders } from "terriajs/lib/ReactViews/Context";
import { TerriaViewerWrapper } from "terriajs/lib/ReactViews/Map/TerriaViewerWrapper";
import { terriaTheme } from "terriajs/lib/ReactViews/StandardUserInterface";
import { BottomBar as TerriaBottomBar } from "terriajs/lib/ReactViews/Map/BottomBar";
import { GlobalTerriaStyles } from "terriajs/lib/ReactViews/StandardUserInterface/GlobalTerriaStyles";
import ViewerMode, { setViewerMode } from "terriajs/lib/Models/ViewerMode";

const ObservedBottomBar = observer(TerriaBottomBar);

const ViewerControls = observer(({ terria }) => {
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
    currentViewerMode === "3d" || preferred3DMode === "3d"
      ? "Disable Terrain"
      : "Enable Terrain";

  const buttonClass =
    "rounded bg-black/70 px-3 py-2 text-sm font-medium text-white shadow-md transition hover:bg-black/80 focus:outline-none focus:ring-2 focus:ring-white/70 disabled:cursor-not-allowed disabled:bg-black/40 disabled:text-white/60";

  return (
    <div className="flex gap-2">
      <button type="button" onClick={handleToggle} className={buttonClass}>
        {label}
      </button>
      <button
        type="button"
        onClick={handleTerrainToggle}
        disabled={currentViewerMode === "2d"}
        className={buttonClass}
      >
        {terrainButtonLabel}
      </button>
    </div>
  );
});

ViewerControls.propTypes = {
  terria: PropTypes.object.isRequired
};

export const TerriaUserInterface = ({ terria, viewState, themeOverrides }) => {
  // Merge theme in order of highest priority: themeOverrides props -> theme config parameter -> default terriaTheme
  const mergedTheme = combine(
    themeOverrides,
    combine(terria.configParameters.theme, terriaTheme, true),
    true
  );

  return (
    <ContextProviders viewState={viewState} theme={mergedTheme}>
      <GlobalTerriaStyles />
      <div className="absolute top-4 right-4 z-10">
        <ViewerControls terria={terria} />
      </div>
      <div className="absolute inset-0 z-0 h-full w-full">
        <TerriaViewerWrapper />
      </div>
      <div className="absolute bottom-0 left-0 ml-2 mr-2 right-0">
        <ObservedBottomBar />
      </div>
    </ContextProviders>
  );
};

TerriaUserInterface.propTypes = {
  terria: PropTypes.object.isRequired,
  viewState: PropTypes.object.isRequired,
  themeOverrides: PropTypes.object
};
