import { useState } from "react";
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
import MappableMixin from "terriajs/lib/ModelMixins/MappableMixin";
import ViewerMode, { setViewerMode } from "terriajs/lib/Models/ViewerMode";
import { CatalogPanel } from "./CatalogPanel";

const ObservedBottomBar = observer(TerriaBottomBar);

const controlButtonClass =
  "rounded bg-black/70 px-3 py-2 text-sm font-medium text-white shadow-md transition hover:bg-black/80 focus:outline-none focus:ring-2 focus:ring-white/70 disabled:cursor-not-allowed disabled:bg-black/40 disabled:text-white/60";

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

ViewerControls.propTypes = {
  terria: PropTypes.object.isRequired
};

const BaseMapSelector = observer(({ terria }) => {
  const [isOpen, setIsOpen] = useState(false);
  const baseMaps = terria?.baseMapsModel?.baseMapItems ?? [];
  const mainViewer = terria?.mainViewer;
  const activeBaseMap = mainViewer?.baseMap;
  const activeMapName =
    activeBaseMap?.name ?? activeBaseMap?.title ?? "Base map";

  const selectBaseMap = action((baseMap) => {
    if (!baseMap || !MappableMixin.isMixedInto(baseMap)) {
      return false;
    }
    terria.mainViewer.setBaseMap(baseMap);
    const baseMapId = baseMap.uniqueId;
    if (baseMapId) {
      terria.setLocalProperty("basemap", baseMapId);
    }
    if (
      terria.currentViewer &&
      typeof terria.currentViewer.notifyRepaintRequired === "function"
    ) {
      terria.currentViewer.notifyRepaintRequired();
    }
    return true;
  });

  const handleTogglePanel = (event) => {
    event?.stopPropagation();
    event?.preventDefault();
    setIsOpen((value) => !value);
  };

  const handleBaseMapClick = (baseMap, event) => {
    event?.stopPropagation();
    event?.preventDefault();
    const changed = selectBaseMap(baseMap);
    if (changed) {
      setIsOpen(false);
    }
  };

  if (!terria || !mainViewer) {
    return null;
  }

  return (
    <div className="relative flex flex-col items-end">
      <button
        type="button"
        onClick={handleTogglePanel}
        className={controlButtonClass}
      >
        {isOpen ? "Hide Base Maps" : "Choose Base Map"}
      </button>
      {isOpen && (
        <div className="mt-2 w-72 max-h-72 overflow-y-auto rounded border border-white/20 bg-black/80 p-4 text-white shadow-lg backdrop-blur-sm">
          <div className="mb-3 text-sm font-medium text-white/80">
            Active base map: {activeMapName}
          </div>
          {baseMaps.length === 0 ? (
            <div className="text-xs text-white/70">
              No base maps are available.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {baseMaps.map((baseMap, index) => {
                const baseMapItem = baseMap.item;
                if (!baseMapItem) {
                  return null;
                }
                const isActive = baseMapItem === activeBaseMap;
                return (
                  <button
                    key={`base-map-${
                      baseMapItem.uniqueId ||
                      baseMapItem.name ||
                      baseMap.image ||
                      index
                    }`}
                    type="button"
                    onClick={(event) => handleBaseMapClick(baseMapItem, event)}
                    className={`group relative overflow-hidden rounded border ${
                      isActive
                        ? "border-white/70 ring-2 ring-white/70"
                        : "border-white/10"
                    } bg-white/10 transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/70`}
                  >
                    {baseMap.image ? (
                      <img
                        src={baseMap.image}
                        alt={baseMapItem.name || "Base map"}
                        className="h-24 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-full items-center justify-center bg-black/40 text-xs text-white/70">
                        No preview
                      </div>
                    )}
                    <span className="block px-2 py-2 text-left text-xs font-medium text-white">
                      {baseMapItem.name || "Unnamed"}
                    </span>
                    {isActive && (
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-white" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

BaseMapSelector.propTypes = {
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
      <div className="absolute top-4 left-4 z-10">
        <CatalogPanel terria={terria} />
      </div>
      <div className="absolute top-4 right-4 z-10 flex flex-col items-end gap-2">
        <ViewerControls terria={terria} />
        <BaseMapSelector terria={terria} />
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
