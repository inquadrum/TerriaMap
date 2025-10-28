import { observer } from "mobx-react";
import PropTypes from "prop-types";
import combine from "terriajs-cesium/Source/Core/combine";
import { ContextProviders } from "terriajs/lib/ReactViews/Context";
import { TerriaViewerWrapper } from "terriajs/lib/ReactViews/Map/TerriaViewerWrapper";
import { terriaTheme } from "terriajs/lib/ReactViews/StandardUserInterface";
import { BottomBar as TerriaBottomBar } from "terriajs/lib/ReactViews/Map/BottomBar";
import { GlobalTerriaStyles } from "terriajs/lib/ReactViews/StandardUserInterface/GlobalTerriaStyles";

const ObservedBottomBar = observer(TerriaBottomBar);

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
