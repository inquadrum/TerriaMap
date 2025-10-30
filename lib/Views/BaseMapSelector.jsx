import { useState } from "react";
import { action } from "mobx";
import { observer } from "mobx-react";
import PropTypes from "prop-types";
import MappableMixin from "terriajs/lib/ModelMixins/MappableMixin";

const controlButtonClass =
  "flex h-10 items-center gap-2 rounded bg-black/70 px-3 text-sm font-medium text-white shadow-md transition hover:bg-black/80 focus:outline-none focus:ring-2 focus:ring-white/70 disabled:cursor-not-allowed disabled:bg-black/40 disabled:text-white/60";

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
        aria-expanded={isOpen}
      >
        <span>Base Map</span>
        <svg
          className={`h-4 w-4 text-white/80 transition-transform ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
            clipRule="evenodd"
          />
        </svg>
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
                    key={baseMapItem.uniqueId || `base-map-${index}`}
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

export default BaseMapSelector;
