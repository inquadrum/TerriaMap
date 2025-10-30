import { runInAction } from "mobx";
import { useEffect, useRef, useState } from "react";
import { observer } from "mobx-react";
import PropTypes from "prop-types";
import SplitDirection from "terriajs-cesium/Source/Scene/SplitDirection";
import GroupMixin from "terriajs/lib/ModelMixins/GroupMixin";
import CatalogMemberMixin, {
  getName
} from "terriajs/lib/ModelMixins/CatalogMemberMixin";
import MappableMixin from "terriajs/lib/ModelMixins/MappableMixin";
import CommonStrata from "terriajs/lib/Models/Definition/CommonStrata";
import hasTraits from "terriajs/lib/Models/Definition/hasTraits";
import SplitterTraits from "terriajs/lib/Traits/TraitsClasses/SplitterTraits";
import OpacityTraits from "terriajs/lib/Traits/TraitsClasses/OpacityTraits";
import DataPreviewModal from "./DataPreviewModal";
import { buildCatalogPreviewSnapshot } from "../utils/buildCatalogPreviewSnapshot";

const INDENT_SIZE = 16;

const CatalogPanelContent = observer(({ terria, activeTab, onPreview }) => {
  useEffect(() => {
    let isMounted = true;
    const loadRoot = async () => {
      try {
        const result = await terria.catalog.group.loadMembers();
        if (isMounted && result?.raiseError) {
          result.raiseError(terria);
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to load catalog root", error);
      }
    };
    loadRoot();
    return () => {
      isMounted = false;
    };
  }, [terria]);

  const rootGroup = terria.catalog.group;
  const members = rootGroup?.memberModels ?? [];

  const showDataTab = activeTab === "data";

  return (
    <div className="flex-1 overflow-y-auto px-2 py-3">
      {showDataTab ? (
        members.length === 0 ? (
          <div className="px-2 text-xs text-white/60">
            No catalog members available.
          </div>
        ) : (
          <div className="space-y-1">
            {members.map((member, index) => (
              <CatalogNode
                key={
                  member.uniqueId ?? `${rootGroup?.uniqueId || "root"}:${index}`
                }
                node={member}
                terria={terria}
                depth={0}
                allowSplitterControls={false}
                onPreview={onPreview}
              />
            ))}
          </div>
        )
      ) : (
        <LayersTab terria={terria} onPreview={onPreview} />
      )}
    </div>
  );
});

CatalogPanelContent.propTypes = {
  terria: PropTypes.object.isRequired,
  activeTab: PropTypes.oneOf(["data", "layers"]).isRequired,
  onPreview: PropTypes.func
};

const CatalogNode = observer(
  ({ node, terria, depth, allowSplitterControls, onPreview }) => {
    if (!node) {
      return null;
    }

    if (GroupMixin.isMixedInto(node)) {
      return (
        <CatalogGroupNode
          group={node}
          terria={terria}
          depth={depth}
          allowSplitterControls={allowSplitterControls}
          onPreview={onPreview}
        />
      );
    }

    return (
      <CatalogItemNode
        item={node}
        terria={terria}
        depth={depth}
        allowSplitterControls={allowSplitterControls}
        onPreview={onPreview}
      />
    );
  }
);

CatalogNode.propTypes = {
  node: PropTypes.object.isRequired,
  terria: PropTypes.object.isRequired,
  depth: PropTypes.number.isRequired,
  allowSplitterControls: PropTypes.bool.isRequired,
  onPreview: PropTypes.func
};

const CatalogGroupNode = observer(
  ({ group, terria, depth, allowSplitterControls, onPreview }) => {
    const [isOpen, setIsOpen] = useState(depth === 0);

    useEffect(() => {
      if (!isOpen || group?.memberModels?.length > 0) {
        return undefined;
      }
      let isActive = true;
      (async () => {
        try {
          const result = await group.loadMembers();
          if (isActive && result?.error) result.raiseError(terria);
        } catch (error) {
          if (isActive) {
            // eslint-disable-next-line no-console
            console.error(`Failed to load group ${getName(group)}`, error);
          }
        }
      })();
      return () => {
        isActive = false;
      };
    }, [group, terria, isOpen]);

    const groupName =
      (CatalogMemberMixin.isMixedInto(group) && getName(group)) ||
      group.uniqueId ||
      "Unnamed group";

    const handleToggle = () => setIsOpen((value) => !value);

    return (
      <div>
        <button
          type="button"
          onClick={handleToggle}
          className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm font-medium text-white/90 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/60"
          style={{ paddingLeft: depth * INDENT_SIZE + 4 }}
          aria-expanded={isOpen}
        >
          <span className="text-xs text-white/60">{isOpen ? "▾" : "▸"}</span>
          <span className="truncate">{groupName}</span>
        </button>
        {isOpen && (
          <div className="mt-1 space-y-1">
            {(group.memberModels ?? []).map((child, index) => (
              <CatalogNode
                key={child.uniqueId ?? `${group.uniqueId || "group"}:${index}`}
                node={child}
                terria={terria}
                depth={depth + 1}
                allowSplitterControls={allowSplitterControls}
                onPreview={onPreview}
              />
            ))}
          </div>
        )}
      </div>
    );
  }
);

CatalogGroupNode.propTypes = {
  group: PropTypes.object.isRequired,
  terria: PropTypes.object.isRequired,
  depth: PropTypes.number.isRequired,
  allowSplitterControls: PropTypes.bool.isRequired,
  onPreview: PropTypes.func
};

const CatalogItemNode = observer(
  ({
    item,
    terria,
    depth,
    allowSplitterControls,
    onTitlePointerDown,
    onTitlePointerUp,
    onPreview = () => {}
  }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const aliveRef = useRef(true);

    useEffect(() => {
      aliveRef.current = true;
      return () => {
        aliveRef.current = false;
      };
    }, []);

    const itemName =
      (CatalogMemberMixin.isMixedInto(item) && getName(item)) ||
      item.uniqueId ||
      "Unnamed item";

    const isInWorkbench = terria.workbench.contains(item);
    const isToggleable = MappableMixin.isMixedInto(item);
    const tooltip = !isToggleable
      ? "This item cannot be displayed on the map."
      : undefined;

    const splitterGloballyDisabled =
      item?.terria?.configParameters?.disableSplitter ?? false;
    const supportsSplitter =
      isToggleable &&
      hasTraits(item, SplitterTraits, "splitDirection") &&
      !item.disableSplitter &&
      !splitterGloballyDisabled;

    const showSplitterButtons =
      allowSplitterControls && supportsSplitter && terria.showSplitter;

    const hasOpacityTrait = hasTraits(item, OpacityTraits, "opacity");
    const opacityControlDisabled =
      hasTraits(item, OpacityTraits, "disableOpacityControl") &&
      item.disableOpacityControl;
    const showOpacityControl =
      allowSplitterControls && hasOpacityTrait && !opacityControlDisabled;

    const showControls = allowSplitterControls
      ? showSplitterButtons || showOpacityControl
      : false;

    const currentSplitDirection = supportsSplitter
      ? item.splitDirection ?? SplitDirection.NONE
      : SplitDirection.NONE;

    useEffect(() => {
      if (!showControls && isExpanded) {
        setIsExpanded(false);
      }
    }, [showControls, isExpanded]);

    const labelClassName = `flex flex-1 cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-white/90 hover:bg-white/10 ${
      isProcessing ? "opacity-70" : ""
    }`;

    const handleChange = async (event) => {
      event.stopPropagation();
      const shouldEnable = event.target.checked;
      if (aliveRef.current) {
        setIsProcessing(true);
      }
      try {
        if (shouldEnable) {
          const result = await terria.workbench.add(item);
          result?.raiseError?.(terria);
        } else {
          terria.workbench.remove(item);
        }
      } catch (error) {
        terria.raiseErrorToUser?.(error);
      } finally {
        if (aliveRef.current) {
          setIsProcessing(false);
        }
      }
    };

    const handleSplitSelection = async (direction) => {
      if (!supportsSplitter) {
        return;
      }
      if (aliveRef.current) {
        setIsProcessing(true);
      }
      try {
        item.setTrait(CommonStrata.user, "splitDirection", direction);
        if (!isInWorkbench) {
          const result = await terria.workbench.add(item);
          result?.raiseError?.(terria);
        }
      } catch (error) {
        terria.raiseErrorToUser?.(error);
      } finally {
        if (aliveRef.current) {
          setIsProcessing(false);
        }
      }
    };

    const handleOpacityChange = (event) => {
      if (!showOpacityControl) {
        return;
      }
      const value = Number(event.target.value);
      if (Number.isNaN(value)) {
        return;
      }
      runInAction(() => {
        item.setTrait(CommonStrata.user, "opacity", value / 100);
      });
    };

    const toggleExpanded = (event) => {
      event?.stopPropagation();
      if (showControls) {
        setIsExpanded((value) => !value);
      }
    };

    const containerPadding = depth * INDENT_SIZE + 4;
    const splitButtonBaseClass =
      "flex-1 rounded border px-2 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-white/70";

    const renderSplitButton = (label, direction) => {
      const isActive = currentSplitDirection === direction;
      const activeClasses = isActive
        ? "border-white/60 bg-white/30 text-white"
        : "border-white/20 bg-white/10 text-white/80 hover:bg-white/15";
      return (
        <button
          key={label}
          type="button"
          className={`${splitButtonBaseClass} ${activeClasses}`}
          onClick={(event) => {
            event.stopPropagation();
            handleSplitSelection(direction);
          }}
          disabled={isProcessing}
        >
          {label}
        </button>
      );
    };

    const opacityPercent = hasOpacityTrait
      ? Math.round((item.opacity ?? 1) * 100)
      : 100;

    const handlePreviewClick = (event) => {
      event.stopPropagation();
      onPreview(item);
    };

    return (
      <div
        className="group rounded px-1 py-1 text-xs text-white/90"
        style={{ paddingLeft: containerPadding }}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleExpanded}
            className={`flex h-5 w-5 items-center justify-center rounded text-[10px] text-white/60 transition hover:bg-white/10 focus:outline-none focus:ring-1 focus:ring-white/60 ${
              showControls ? "" : "opacity-50"
            }`}
            aria-label={isExpanded ? "Collapse controls" : "Expand controls"}
            aria-expanded={isExpanded}
          >
            {isExpanded ? "▾" : "▸"}
          </button>
          <label className={labelClassName} title={tooltip}>
            <input
              type="checkbox"
              className="h-3.5 w-3.5 rounded border-white/30 bg-transparent text-emerald-400 accent-emerald-400 focus:outline-none focus:ring-1 focus:ring-white/70"
              checked={isInWorkbench}
              onChange={handleChange}
              disabled={isProcessing || !isToggleable}
            />
            <span
              className="flex-1 truncate"
              onMouseDown={(event) => {
                if (event.button !== 0) {
                  return;
                }
                onTitlePointerDown?.(event);
              }}
              onMouseUp={(event) => {
                if (event.button !== 0) {
                  return;
                }
                onTitlePointerUp?.(event);
              }}
              onTouchStart={(event) => {
                onTitlePointerDown?.(event);
              }}
              onTouchEnd={(event) => {
                onTitlePointerUp?.(event);
              }}
            >
              {itemName}
            </span>
          </label>
          <div
            className="ml-1 flex items-center opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 pointer-events-none group-hover:pointer-events-auto group-focus-within:pointer-events-auto"
            onMouseDown={(event) => event.stopPropagation()}
            onTouchStart={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-sm font-semibold text-white shadow-md transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white/70"
              title="About data"
              aria-label="About data"
              onClick={handlePreviewClick}
            >
              ?
            </button>
          </div>
        </div>
        {isExpanded && showControls ? (
          <div className="mt-3 space-y-3 pl-7 pr-2">
            {showSplitterButtons ? (
              <div className="flex gap-2">
                {renderSplitButton("Left", SplitDirection.LEFT)}
                {renderSplitButton("Both", SplitDirection.NONE)}
                {renderSplitButton("Right", SplitDirection.RIGHT)}
              </div>
            ) : null}
            {showOpacityControl ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wide text-white/70">
                  <span>Opacity</span>
                  <span>{opacityPercent}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={opacityPercent}
                  onChange={handleOpacityChange}
                  className="w-full accent-emerald-400"
                  onMouseDown={(event) => event.stopPropagation()}
                  onPointerDown={(event) => event.stopPropagation()}
                  onTouchStart={(event) => event.stopPropagation()}
                  onDragStart={(event) => {
                    event.stopPropagation();
                    event.preventDefault();
                  }}
                  draggable={false}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }
);

CatalogItemNode.propTypes = {
  item: PropTypes.object.isRequired,
  terria: PropTypes.object.isRequired,
  depth: PropTypes.number.isRequired,
  allowSplitterControls: PropTypes.bool.isRequired,
  onTitlePointerDown: PropTypes.func,
  onTitlePointerUp: PropTypes.func,
  onPreview: PropTypes.func
};

export const CatalogPanel = ({ terria }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("data");
  const [previewItem, setPreviewItem] = useState(null);

  const handlePreviewRequest = (item) => {
    setPreviewItem(item ? buildCatalogPreviewSnapshot(item) : null);
  };

  const closePreview = () => {
    setPreviewItem(null);
  };

  const togglePanel = () => {
    setIsOpen((value) => !value);
  };

  return (
    <div className="flex flex-col items-start">
      <button
        type="button"
        onClick={togglePanel}
        className="flex h-10 items-center gap-2 rounded bg-black/70 px-3 text-sm font-medium text-white shadow-md transition hover:bg-black/80 focus:outline-none focus:ring-2 focus:ring-white/70"
        aria-expanded={isOpen}
        aria-controls="catalog-panel"
      >
        <span>Data Catalogue</span>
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
      {isOpen ? (
        <div id="catalog-panel" className="mt-2">
          <div
            className="flex w-80 flex-col overflow-hidden rounded border border-white/20 bg-black/80 text-white shadow-xl backdrop-blur-sm"
            style={{ maxHeight: "calc(100vh - 2rem)" }}
          >
            <div className="border-b border-white/20 px-2">
              <div className="grid grid-cols-2 gap-1 py-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("data")}
                  className={`rounded px-3 py-2 text-xs font-semibold uppercase tracking-wide transition focus:outline-none focus:ring-2 focus:ring-white/60 ${
                    activeTab === "data"
                      ? "bg-white/25 text-white"
                      : "bg-white/10 text-white/70 hover:bg-white/15"
                  }`}
                >
                  Data
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("layers")}
                  className={`rounded px-3 py-2 text-xs font-semibold uppercase tracking-wide transition focus:outline-none focus:ring-2 focus:ring-white/60 ${
                    activeTab === "layers"
                      ? "bg-white/25 text-white"
                      : "bg-white/10 text-white/70 hover:bg-white/15"
                  }`}
                >
                  Layers
                </button>
              </div>
            </div>
            <CatalogPanelContent
              terria={terria}
              activeTab={activeTab}
              onPreview={handlePreviewRequest}
            />
          </div>
        </div>
      ) : null}
      <DataPreviewModal
        isOpen={Boolean(previewItem)}
        previewSnapshot={previewItem ?? undefined}
        onClose={closePreview}
      />
    </div>
  );
};

CatalogPanel.propTypes = {
  terria: PropTypes.object.isRequired
};

const LayersTab = observer(({ terria, onPreview }) => {
  const items = terria.workbench?.items ? [...terria.workbench.items] : [];
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverKey, setDragOverKey] = useState(null);

  if (items.length === 0) {
    return (
      <div className="px-2 text-xs text-white/60">
        No layers are currently enabled.
      </div>
    );
  }

  const getItemKey = (item, index) =>
    item.uniqueId || getName(item) || item.name || `layer-${index}`;

  const findIndex = (target) =>
    items.findIndex((candidate) => candidate === target);

  const resetDragState = () => {
    setDraggedItem(null);
    setDragOverKey(null);
  };

  const handleDragStart = (item) => (event) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.matches('input[type="range"]') ||
        target.closest('input[type="range"]'))
    ) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    setDraggedItem(item);
    setDragOverKey(null);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      try {
        event.dataTransfer.setData("text/plain", item.uniqueId ?? "");
      } catch (_err) {
        // Ignore setData errors on unsupported browsers.
      }
    }
  };

  const handleDragOver = (itemKey, item) => (event) => {
    if (!draggedItem || draggedItem === item) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    if (dragOverKey !== itemKey) {
      setDragOverKey(itemKey);
    }
  };

  const handleDragLeave = (itemKey) => () => {
    if (dragOverKey === itemKey) {
      setDragOverKey(null);
    }
  };

  const handleDropOnItem = (itemKey, targetItem) => (event) => {
    event.preventDefault();
    if (!draggedItem || draggedItem === targetItem) {
      resetDragState();
      return;
    }
    const draggedIndex = findIndex(draggedItem);
    const targetIndex = findIndex(targetItem);
    if (draggedIndex < 0 || targetIndex < 0) {
      resetDragState();
      return;
    }
    let newIndex = targetIndex;
    if (draggedIndex < targetIndex) {
      newIndex = Math.max(0, targetIndex - 1);
    }
    terria.workbench.moveItemToIndex(draggedItem, newIndex);
    resetDragState();
  };

  const handleDropAtEnd = (event) => {
    event.preventDefault();
    if (!draggedItem) {
      return;
    }
    const draggedIndex = findIndex(draggedItem);
    if (draggedIndex < 0) {
      resetDragState();
      return;
    }
    terria.workbench.moveItemToIndex(draggedItem, items.length - 1);
    resetDragState();
  };

  const handleDragEnd = () => {
    resetDragState();
  };

  return (
    <div className="space-y-2">
      {items.map((item, index) => {
        const itemKey = getItemKey(item, index);
        return (
          <LayerListItem
            key={itemKey}
            item={item}
            itemKey={itemKey}
            terria={terria}
            isDragOver={dragOverKey === itemKey}
            isDragging={draggedItem === item}
            onDragStart={handleDragStart(item)}
            onDragOver={handleDragOver(itemKey, item)}
            onDragLeave={handleDragLeave(itemKey)}
            onDrop={handleDropOnItem(itemKey, item)}
            onDragEnd={handleDragEnd}
            onPreview={onPreview}
          />
        );
      })}
      {draggedItem ? (
        <div
          className={`h-6 rounded border ${
            dragOverKey === "__bottom"
              ? "border-white/50 bg-white/10"
              : "border-dashed border-white/15"
          } text-center text-[10px] uppercase tracking-wide text-white/40 transition`}
          onDragOver={(event) => {
            event.preventDefault();
            if (event.dataTransfer) {
              event.dataTransfer.dropEffect = "move";
            }
            setDragOverKey("__bottom");
          }}
          onDragLeave={() => {
            if (dragOverKey === "__bottom") {
              setDragOverKey(null);
            }
          }}
          onDrop={handleDropAtEnd}
        >
          Drop to send to back
        </div>
      ) : (
        <div className="h-2" />
      )}
    </div>
  );
});

const LayerListItem = observer(
  ({
    item,
    terria,
    itemKey,
    isDragOver,
    isDragging,
    onDragStart,
    onDragOver,
    onDragLeave,
    onDrop,
    onDragEnd,
    onPreview
  }) => {
    const containerRef = useRef(null);
    const releaseHandlerRef = useRef(null);

    const removeReleaseListeners = () => {
      if (releaseHandlerRef.current) {
        window.removeEventListener("mouseup", releaseHandlerRef.current);
        window.removeEventListener("touchend", releaseHandlerRef.current);
        window.removeEventListener("touchcancel", releaseHandlerRef.current);
        releaseHandlerRef.current = null;
      }
    };

    const disableDrag = () => {
      if (containerRef.current) {
        containerRef.current.draggable = false;
      }
      removeReleaseListeners();
    };

    useEffect(() => {
      return () => {
        removeReleaseListeners();
      };
    }, []);

    const enableDrag = () => {
      if (containerRef.current) {
        containerRef.current.draggable = true;
      }
      if (!releaseHandlerRef.current) {
        const handler = () => {
          disableDrag();
        };
        releaseHandlerRef.current = handler;
        window.addEventListener("mouseup", handler);
        window.addEventListener("touchend", handler);
        window.addEventListener("touchcancel", handler);
      }
    };

    return (
      <div
        ref={containerRef}
        data-layer-item={itemKey}
        draggable={false}
        onMouseLeave={(event) => {
          if (event.buttons === 0) {
            disableDrag();
          }
        }}
        onDragStart={(event) => {
          if (!containerRef.current?.draggable) {
            event.preventDefault();
            return;
          }
          onDragStart?.(event);
        }}
        onDragOver={onDragOver}
        onDragLeave={(event) => {
          onDragLeave?.(event);
        }}
        onDrop={(event) => {
          onDrop?.(event);
          disableDrag();
        }}
        onDragEnd={(event) => {
          onDragEnd?.(event);
          disableDrag();
        }}
        className={`rounded border border-transparent transition ${
          isDragOver ? "border-white/50 bg-white/10" : ""
        } ${isDragging ? "opacity-60" : ""}`}
      >
        <CatalogItemNode
          item={item}
          terria={terria}
          depth={0}
          allowSplitterControls
          onTitlePointerDown={(event) => {
            if (event.type === "mousedown" && event.button !== 0) {
              return;
            }
            enableDrag();
          }}
          onTitlePointerUp={(event) => {
            if (event.type === "mouseup" && event.button !== 0) {
              return;
            }
            disableDrag();
          }}
          onPreview={onPreview}
        />
      </div>
    );
  }
);

LayersTab.propTypes = {
  terria: PropTypes.object.isRequired,
  onPreview: PropTypes.func
};

LayerListItem.propTypes = {
  item: PropTypes.object.isRequired,
  terria: PropTypes.object.isRequired,
  itemKey: PropTypes.string.isRequired,
  isDragOver: PropTypes.bool.isRequired,
  isDragging: PropTypes.bool.isRequired,
  onDragStart: PropTypes.func,
  onDragOver: PropTypes.func,
  onDragLeave: PropTypes.func,
  onDrop: PropTypes.func,
  onDragEnd: PropTypes.func,
  onPreview: PropTypes.func
};
