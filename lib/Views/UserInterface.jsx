import PropTypes from "prop-types";
import { observer } from "mobx-react";
import combine from "terriajs-cesium/Source/Core/combine";
import Button from "terriajs/lib/Styled/Button";
import Box from "terriajs/lib/Styled/Box";
import { ContextProviders } from "terriajs/lib/ReactViews/Context";
import { TerriaViewerWrapper } from "terriajs/lib/ReactViews/Map/TerriaViewerWrapper";
import ViewerMode, { setViewerMode } from "terriajs/lib/Models/ViewerMode";
import { terriaTheme } from "terriajs/lib/ReactViews/StandardUserInterface";

export const TerriaUserInterface = observer(
  ({ terria, viewState, themeOverrides }) => {
    // Merge theme in order of highest priority: themeOverrides props -> theme config parameter -> default terriaTheme
    const mergedTheme = combine(
      themeOverrides,
      combine(terria.configParameters.theme, terriaTheme, true),
      true
    );

    const toggleViewerMode = () => {
      const is3D = terria.mainViewer.viewerMode === ViewerMode.Cesium;
      const nextMode = is3D ? "2d" : "3d";
      setViewerMode(nextMode, terria.mainViewer);
      terria.setLocalProperty("viewermode", nextMode);
      if (terria.currentViewer?.notifyRepaintRequired) {
        terria.currentViewer.notifyRepaintRequired();
      }
    };

    const buttonText =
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
          css={{ top: 16, right: 16, zIndex: 10, pointerEvents: "none" }}
        >
          <Button
            primary
            onClick={toggleViewerMode}
            css={{ pointerEvents: "auto" }}
          >
            {buttonText}
          </Button>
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
