import PropTypes from "prop-types";
import { observer } from "mobx-react";
import Terria from "terriajs/lib/Models/Terria";
import LocationBar from "./LocationBar";
import DistanceLegend from "./DistanceLegend";
import MapCreditLogo from "./MapCreditLogo";

const BottomBarComponent = ({ terria }) => {
  const currentViewer = terria?.currentViewer;
  const mouseCoords = currentViewer?.mouseCoords;

  if (!mouseCoords) {
    return null;
  }

  const creditContent = currentViewer ? (
    <MapCreditLogo currentViewer={currentViewer} />
  ) : null;

  return (
    <div className="pointer-events-none flex w-full items-end justify-between px-3 pb-3">
      {creditContent && (
        <div className="pointer-events-auto">{creditContent}</div>
      )}
      <div className="pointer-events-auto flex flex-wrap items-end justify-end gap-3">
        <LocationBar mouseCoords={mouseCoords} />
        <DistanceLegend terria={terria} />
      </div>
    </div>
  );
};

BottomBarComponent.propTypes = {
  terria: PropTypes.instanceOf(Terria).isRequired
};

export const BottomBar = observer(BottomBarComponent);

export default BottomBar;
