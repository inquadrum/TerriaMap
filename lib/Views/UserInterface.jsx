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

const ViewerModeToggleButton = observer(({ terria }) => {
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
  const nextViewerMode = currentViewerMode === "2d" ? "3dsmooth" : "2d";

  const handleToggle = action((event) => {
    event?.stopPropagation();
    setViewerMode(nextViewerMode, mainViewer);
    terria.setLocalProperty("viewermode", nextViewerMode);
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
    currentViewerMode === "2d" ? "Switch to 3D (Smooth)" : "Switch to 2D";

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="rounded bg-black/70 px-3 py-2 text-sm font-medium text-white shadow-md transition hover:bg-black/80 focus:outline-none focus:ring-2 focus:ring-white/70"
    >
      {label}
    </button>
  );
});

ViewerModeToggleButton.propTypes = {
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
        <ViewerModeToggleButton terria={terria} />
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
