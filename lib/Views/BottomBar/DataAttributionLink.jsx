import { autorun } from "mobx";
import { observer } from "mobx-react";
import PropTypes from "prop-types";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Terria from "terriajs/lib/Models/Terria";
import DataAttributionModal from "./DataAttributionModal";

export const DataAttributionLink = observer(({ terria }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const currentViewer = terria?.currentViewer;
  const attributions = currentViewer?.attributions ?? [];
  const searchProviders = terria?.searchBarModel?.locationSearchProvidersArray;

  const searchAttributions = useMemo(() => {
    const providers = searchProviders ?? [];
    return providers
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
  }, [searchProviders]);

  useEffect(() => {
    if (!currentViewer) {
      return undefined;
    }
    const disposer = autorun(() => {
      const hasViewerAttributions =
        Array.isArray(currentViewer.attributions) &&
        currentViewer.attributions.length > 0;
      const hasSearchAttributions = searchAttributions.length > 0;
      if (!hasViewerAttributions && !hasSearchAttributions) {
        setIsOpen(false);
      }
    });
    return () => {
      disposer();
    };
  }, [currentViewer, searchAttributions]);

  if (
    !currentViewer ||
    (attributions.length === 0 && searchAttributions.length === 0)
  ) {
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
        className="flex h-10 items-center rounded bg-black/70 px-3 text-sm font-medium text-white shadow-md transition hover:bg-black/80 focus:outline-none focus:ring-2 focus:ring-white/70"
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
