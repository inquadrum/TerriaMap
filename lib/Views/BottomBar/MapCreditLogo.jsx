import { observer } from "mobx-react";
import PropTypes from "prop-types";
import { useMemo } from "react";
import CreditDisplay from "terriajs-cesium/Source/Scene/CreditDisplay";
import GlobeOrMap from "terriajs/lib/Models/GlobeOrMap";

const enhanceCreditHtml = (html) => {
  if (typeof document === "undefined") {
    return html;
  }
  const template = document.createElement("template");
  template.innerHTML = html;
  template.content.querySelectorAll("a").forEach((anchor) => {
    anchor.setAttribute("target", "_blank");
    anchor.setAttribute("rel", "noopener noreferrer");
    anchor.classList.add("inline-flex", "items-center", "gap-1", "text-white");
  });
  template.content.querySelectorAll("img").forEach((img) => {
    img.style.maxHeight = "20px";
    img.style.width = "auto";
  });
  return template.innerHTML;
};

export const MapCreditLogo = observer(({ currentViewer }) => {
  const creditHtml = useMemo(() => {
    if (!currentViewer) {
      return "";
    }

    if (currentViewer.type === "Leaflet") {
      const prefix =
        typeof currentViewer.attributionPrefix === "string"
          ? currentViewer.attributionPrefix
          : undefined;
      return prefix || "";
    }

    return CreditDisplay.cesiumCredit?.html || "";
  }, [currentViewer]);

  const enhancedHtml = useMemo(
    () => (creditHtml ? enhanceCreditHtml(creditHtml) : ""),
    [creditHtml]
  );

  if (!creditHtml) {
    return null;
  }

  return (
    <div
      className="flex h-10 items-center rounded border border-white/20 bg-black/70 px-3 text-sm text-white shadow-md backdrop-blur-sm"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: enhancedHtml }}
    />
  );
});

MapCreditLogo.propTypes = {
  currentViewer: PropTypes.instanceOf(GlobeOrMap)
};

export default MapCreditLogo;
