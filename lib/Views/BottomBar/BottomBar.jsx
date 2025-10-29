import PropTypes from "prop-types";
import { observer } from "mobx-react";
import Terria from "terriajs/lib/Models/Terria";
import LocationBar from "./LocationBar";

const BottomBarComponent = ({ terria }) => {
  const mouseCoords = terria?.currentViewer?.mouseCoords;

  if (!mouseCoords) {
    return null;
  }

  return (
    <div className="pointer-events-none flex w-full justify-start px-3 pb-3">
      <div className="pointer-events-auto">
        <LocationBar mouseCoords={mouseCoords} />
      </div>
    </div>
  );
};

BottomBarComponent.propTypes = {
  terria: PropTypes.instanceOf(Terria).isRequired
};

export const BottomBar = observer(BottomBarComponent);

export default BottomBar;
