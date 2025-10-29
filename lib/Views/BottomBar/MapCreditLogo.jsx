import { observer } from "mobx-react";
import PropTypes from "prop-types";
import CreditDisplay from "terriajs-cesium/Source/Scene/CreditDisplay";
import GlobeOrMap from "terriajs/lib/Models/GlobeOrMap";

export const MapCreditLogo = observer(({ currentViewer }) => {
  if (!currentViewer) {
    return null;
  }

  let creditHtml = "";

  if (currentViewer.type === "Leaflet") {
    const prefix =
      typeof currentViewer.attributionPrefix === "string"
        ? currentViewer.attributionPrefix
        : undefined;
    if (!prefix) {
      return null;
    }
    creditHtml = prefix;
  } else {
    creditHtml = CreditDisplay.cesiumCredit.html;
  }

  if (!creditHtml) {
    return null;
  }

  return (
    <div
      className="flex items-center rounded-md border border-white/20 bg-black/70 px-2 py-1 shadow-lg backdrop-blur-sm"
      dangerouslySetInnerHTML={{ __html: creditHtml }}
    />
  );
});

MapCreditLogo.propTypes = {
  currentViewer: PropTypes.instanceOf(GlobeOrMap)
};

export default MapCreditLogo;
