import PropTypes from "prop-types";
import { useState } from "react";
import { observer } from "mobx-react";
import combine from "terriajs-cesium/Source/Core/combine";
import Button from "terriajs/lib/Styled/Button";
import Box from "terriajs/lib/Styled/Box";
import MappableMixin from "terriajs/lib/ModelMixins/MappableMixin";
import { ContextProviders } from "terriajs/lib/ReactViews/Context";
import { TerriaViewerWrapper } from "terriajs/lib/ReactViews/Map/TerriaViewerWrapper";
import ViewerMode, { setViewerMode } from "terriajs/lib/Models/ViewerMode";
import { GLYPHS, StyledIcon } from "terriajs/lib/Styled/Icon";
import { terriaTheme } from "terriajs/lib/ReactViews/StandardUserInterface";

export const TerriaUserInterface = observer(
  ({ terria, viewState, themeOverrides }) => {
    // Merge theme in order of highest priority: themeOverrides props -> theme config parameter -> default terriaTheme
    const mergedTheme = combine(
      themeOverrides,
      combine(terria.configParameters.theme, terriaTheme, true),
      true
    );

    const [showBaseMapList, setShowBaseMapList] = useState(false);

    const toggleViewerMode = () => {
      const is3D = terria.mainViewer.viewerMode === ViewerMode.Cesium;
      const nextMode = is3D ? "2d" : "3d";
      setViewerMode(nextMode, terria.mainViewer);
      terria.setLocalProperty("viewermode", nextMode);
      if (terria.currentViewer?.notifyRepaintRequired) {
        terria.currentViewer.notifyRepaintRequired();
      }
    };

    const toggleBaseMapList = () => setShowBaseMapList((previous) => !previous);

    const selectBaseMap = (baseMap) => {
      if (!baseMap || !MappableMixin.isMixedInto(baseMap)) return;
      terria.mainViewer.setBaseMap(baseMap);
      if (baseMap.uniqueId) {
        terria.setLocalProperty("basemap", baseMap.uniqueId);
      }
      setShowBaseMapList(false);
    };

    const toggleViewerModeText =
      terria.mainViewer.viewerMode === ViewerMode.Cesium
        ? "Switch to 2D"
        : "Switch to 3D";

    return (
      <ContextProviders viewState={viewState} theme={mergedTheme}>
        <Box
          position="absolute"
          css={{ top: 0, zIndex: 0 }}
          fullWidth
          fullHeight
        >
          <TerriaViewerWrapper />
        </Box>
        <Box
          position="absolute"
          css={{
            top: 16,
            right: 16,
            zIndex: 10,
            pointerEvents: "none"
          }}
        >
          <Box column css={{ gap: 8, pointerEvents: "auto", minWidth: 180 }}>
            <Button primary onClick={toggleViewerMode}>
              {toggleViewerModeText}
            </Button>
            <Button secondary onClick={toggleBaseMapList}>
              Select Base Map
            </Button>
            {showBaseMapList && (
              <Box
                column
                css={{
                  gap: 4,
                  background: "rgba(0, 0, 0, 0.7)",
                  padding: 8,
                  borderRadius: 4,
                  pointerEvents: "auto"
                }}
              >
                {terria.baseMapsModel.baseMapItems.map((baseMap) => {
                  const baseItem = baseMap.item;
                  const isActive = baseItem === terria.mainViewer.baseMap;
                  if (!baseItem) return null;
                  return (
                    <Button
                      key={baseItem.uniqueId || baseItem.name}
                      secondary
                      fullWidth
                      onClick={() => selectBaseMap(baseItem)}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          width: "100%",
                          justifyContent: "flex-start"
                        }}
                      >
                        {isActive && (
                          <StyledIcon
                            glyph={GLYPHS.right}
                            styledWidth="12px"
                            displayInline
                            dark
                          />
                        )}
                        <span>{baseItem.name || "Basemap"}</span>
                      </span>
                    </Button>
                  );
                })}
              </Box>
            )}
          </Box>
        </Box>
      </ContextProviders>
    );
  }
);

TerriaUserInterface.propTypes = {
  terria: PropTypes.object.isRequired,
  viewState: PropTypes.object.isRequired,
  themeOverrides: PropTypes.object
};
