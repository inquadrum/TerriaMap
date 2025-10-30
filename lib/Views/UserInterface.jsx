import PropTypes from "prop-types";
import combine from "terriajs-cesium/Source/Core/combine";
import { ContextProviders } from "terriajs/lib/ReactViews/Context";
import { TerriaViewerWrapper } from "./TerriaViewerWrapper";
import { terriaTheme } from "terriajs/lib/ReactViews/StandardUserInterface";
import { CatalogPanel } from "./CatalogPanel";
import BottomBar from "./BottomBar/BottomBar";
import NavigationBar from "./NavigationBar";
import BaseMapSelector from "./BaseMapSelector";
import ViewerControls from "./ViewerControls";

export const TerriaUserInterface = ({ terria, viewState, themeOverrides }) => {
  // Merge theme in order of highest priority: themeOverrides props -> theme config parameter -> default terriaTheme
  const mergedTheme = combine(
    themeOverrides,
    combine(terria.configParameters.theme, terriaTheme, true),
    true
  );

  return (
    <ContextProviders viewState={viewState} theme={mergedTheme}>
      <div className="absolute top-4 left-4 z-10">
        <CatalogPanel terria={terria} />
      </div>
      <div className="absolute top-1/2 right-4 z-10 -translate-y-1/2">
        <NavigationBar terria={terria} />
      </div>
      <div className="absolute top-4 right-4 z-10 flex items-start justify-end gap-2">
        <BaseMapSelector terria={terria} />
        <ViewerControls terria={terria} />
      </div>
      <div className="absolute inset-0 z-0 h-full w-full">
        <TerriaViewerWrapper />
      </div>
      <div className="absolute bottom-0 left-0 right-0 z-10">
        <BottomBar terria={terria} />
      </div>
    </ContextProviders>
  );
};

TerriaUserInterface.propTypes = {
  terria: PropTypes.object.isRequired,
  viewState: PropTypes.object.isRequired,
  themeOverrides: PropTypes.object
};
