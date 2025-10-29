import PropTypes from "prop-types";
import { observer } from "mobx-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import MouseCoords from "terriajs/lib/ReactViewModels/MouseCoords";

const labelClass =
  "text-[0.65rem] uppercase tracking-wide text-white/60 transition-colors duration-150 group-hover:text-white/80";
const valueClass =
  "font-mono text-xs text-white/90 group-hover:text-white px-1";
const sectionClass = "flex items-center gap-1 px-3 py-1";

const setInnerText = (ref, value) => {
  if (ref?.current) {
    ref.current.innerText = value ?? "—";
  }
};

export const LocationBar = observer(({ mouseCoords }) => {
  const { t } = useTranslation();

  const elevationRef = useRef(null);
  const longitudeRef = useRef(null);
  const latitudeRef = useRef(null);
  const utmZoneRef = useRef(null);
  const eastRef = useRef(null);
  const northRef = useRef(null);

  useEffect(() => {
    if (!mouseCoords) {
      return;
    }

    // We update the DOM directly to avoid re-rendering the entire button on every
    // mouse move; coordinates can change dozens of times per second.
    const updateValues = () => {
      setInnerText(elevationRef, mouseCoords.elevation);
      setInnerText(longitudeRef, mouseCoords.longitude);
      setInnerText(latitudeRef, mouseCoords.latitude);
      setInnerText(utmZoneRef, mouseCoords.utmZone);
      setInnerText(eastRef, mouseCoords.east);
      setInnerText(northRef, mouseCoords.north);
    };

    updateValues();
    if (mouseCoords.updateEvent?.addEventListener) {
      const dispose = mouseCoords.updateEvent.addEventListener(updateValues);
      return () => {
        if (typeof dispose === "function") {
          dispose();
        }
      };
    }
  }, [mouseCoords]);

  if (!mouseCoords) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={mouseCoords.toggleUseProjection}
      className="group flex h-10 items-center divide-x divide-white/10 rounded-md border border-white/20 bg-black/70 text-white shadow-lg backdrop-blur-sm transition hover:border-white/40 focus:outline-none focus:ring-2 focus:ring-white/40"
    >
      {!mouseCoords.useProjection ? (
        <>
          <div className={sectionClass}>
            <span className={labelClass}>{t("legend.lat")}</span>
            <span ref={latitudeRef} className={valueClass}>
              {mouseCoords.latitude ?? "—"}
            </span>
          </div>
          <div className={sectionClass}>
            <span className={labelClass}>{t("legend.lon")}</span>
            <span ref={longitudeRef} className={valueClass}>
              {mouseCoords.longitude ?? "—"}
            </span>
          </div>
        </>
      ) : (
        <>
          <div className={sectionClass}>
            <span className={labelClass}>{t("legend.zone")}</span>
            <span ref={utmZoneRef} className={valueClass}>
              {mouseCoords.utmZone ?? "—"}
            </span>
          </div>
          <div className={sectionClass}>
            <span className={labelClass}>{t("legend.e")}</span>
            <span ref={eastRef} className={valueClass}>
              {mouseCoords.east ?? "—"}
            </span>
          </div>
          <div className={sectionClass}>
            <span className={labelClass}>{t("legend.n")}</span>
            <span ref={northRef} className={valueClass}>
              {mouseCoords.north ?? "—"}
            </span>
          </div>
        </>
      )}
      <div className={sectionClass}>
        <span className={labelClass}>{t("legend.elev")}</span>
        <span ref={elevationRef} className={valueClass}>
          {mouseCoords.elevation ?? "—"}
        </span>
      </div>
    </button>
  );
});

LocationBar.propTypes = {
  mouseCoords: PropTypes.instanceOf(MouseCoords)
};

export default LocationBar;
