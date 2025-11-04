import { observer } from "mobx-react";
import LocationBar from "./LocationBar";
import DistanceLegend from "./DistanceLegend";
import MapCreditLogo from "./MapCreditLogo";
import DataAttributionLink from "./DataAttributionLink";
import { useTerria } from "../hooks/useTerria";

const BottomBarComponent = () => {
  const terria = useTerria();
  const currentViewer = terria?.currentViewer;
  const mouseCoords = currentViewer?.mouseCoords;

  if (!mouseCoords) {
    return null;
  }

  const hasCreditsLink =
    currentViewer?.attributions && currentViewer.attributions.length > 0;

  return (
    <div className="pointer-events-none flex w-full items-end justify-between px-3 pb-3">
      <div className="pointer-events-auto flex items-center gap-3">
        <MapCreditLogo currentViewer={currentViewer} />
        {hasCreditsLink ? <DataAttributionLink /> : null}
      </div>
      <div className="pointer-events-auto flex flex-wrap items-end justify-end gap-3">
        <LocationBar mouseCoords={mouseCoords} />
        <DistanceLegend />
      </div>
    </div>
  );
};

export const BottomBar = observer(BottomBarComponent);

export default BottomBar;
