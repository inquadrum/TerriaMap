import { autorun } from "mobx";
import { observer } from "mobx-react";
import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Terria from "terriajs/lib/Models/Terria";
import DataAttributionModal from "./DataAttributionModal";

export const DataAttributionLink = observer(({ terria }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const currentViewer = terria?.currentViewer;
  const attributions = currentViewer?.attributions ?? [];
  const searchProviders =
    terria?.searchBarModel?.locationSearchProvidersArray ?? [];
  const searchAttributions = searchProviders
    .map((provider) => {
      const atts = provider?.attributions;
      if (!atts) {
        return [];
      }
      if (Array.isArray(atts)) {
        return atts.flat ? atts.flat() : atts;
      }
      return [];
    })
    .flat()
    .filter((entry) => typeof entry === "string" && entry.trim().length > 0);

  useEffect(() => {
    if (!currentViewer) {
      return undefined;
    }
    const disposer = autorun(() => {
      const hasAttributions =
        Array.isArray(currentViewer.attributions) &&
        currentViewer.attributions.length > 0;
      if (!hasAttributions) {
        setIsOpen(false);
      }
    });
    return () => {
      disposer();
    };
  }, [currentViewer]);

  if (!currentViewer || attributions.length === 0) {
    return null;
  }

  const handleOpen = (event) => {
    event?.preventDefault();
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/80 transition hover:border-white/60 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/60"
      >
        {t("map.extraCreditLinks.credits")}
      </button>
      <DataAttributionModal
        isOpen={isOpen}
        onClose={handleClose}
        attributions={attributions}
        searchAttributions={searchAttributions}
      />
    </>
  );
});

DataAttributionLink.propTypes = {
  terria: PropTypes.instanceOf(Terria).isRequired
};

export default DataAttributionLink;
