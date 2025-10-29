import PropTypes from "prop-types";
import { observer } from "mobx-react";
import Terria from "terriajs/lib/Models/Terria";
import LocationBar from "./LocationBar";
import DistanceLegend from "./DistanceLegend";

const BottomBarComponent = ({ terria }) => {
  const mouseCoords = terria?.currentViewer?.mouseCoords;

  if (!mouseCoords) {
    return null;
  }

  return (
    <div className="pointer-events-none flex w-full justify-between px-3 pb-3">
      <div className="pointer-events-auto flex flex-wrap items-end gap-3">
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
