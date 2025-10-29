import PropTypes from "prop-types";
import { useId } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

const DEFAULT_CONTAINER_ID = "map-data-attribution";

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const convertMarkdownLinksToHtml = (text) =>
  String(text).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label, url) => {
    const safeUrl = escapeHtml(String(url).trim());
    const safeLabel = escapeHtml(String(label).trim());
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="underline text-sky-300 hover:text-sky-200">${safeLabel}</a>`;
  });

const ensureContainer = () => {
  if (typeof document === "undefined") {
    return null;
  }
  const existing = document.getElementById(DEFAULT_CONTAINER_ID);
  if (existing) {
    return existing;
  }
  const element = document.createElement("div");
  element.id = DEFAULT_CONTAINER_ID;
  document.body.appendChild(element);
  return element;
};

export const DataAttributionModal = ({
  isOpen,
  onClose,
  attributions,
  searchAttributions
}) => {
  const { t } = useTranslation();
  const titleId = useId();
  if (!isOpen) {
    return null;
  }

  const container = ensureContainer();
  if (!container) {
    return null;
  }

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose?.();
    }
  };

  return createPortal(
    <div
      role="presentation"
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[80vh] w-[min(90vw,32rem)] flex-col gap-4 overflow-hidden rounded-xl border border-white/20 bg-slate-900/95 p-6 text-white shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/10 text-lg font-semibold text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/60"
          aria-label={t("map.extraCreditLinks.close", "Close data attribution")}
        >
          ×
        </button>
        <header>
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">
            {t("map.extraCreditLinks.mapCredits")}
          </h2>
        </header>
        <div className="flex-1 overflow-y-auto pr-1">
          <section className="space-y-3">
            <h3 className="text-base font-semibold uppercase tracking-wide text-white/70">
              {t("map.extraCreditLinks.dataProvider")}
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed text-white/80">
              {attributions.map((attribution, index) => (
                <li
                  // eslint-disable-next-line react/no-danger
                  dangerouslySetInnerHTML={{ __html: attribution }}
                  key={`data-provider-${index}`}
                  className="rounded bg-white/5 px-3 py-2"
                />
              ))}
            </ul>
          </section>
          {searchAttributions.length > 0 ? (
            <section className="mt-6 space-y-3">
              <h3 className="text-base font-semibold uppercase tracking-wide text-white/70">
                {t("map.extraCreditLinks.searchProvider")}
              </h3>
              <ul className="space-y-2 list-disc pl-5 text-sm leading-relaxed text-white/80">
                {searchAttributions.map((attribution, index) => (
                  <li
                    // eslint-disable-next-line react/no-danger
                    dangerouslySetInnerHTML={{
                      __html: convertMarkdownLinksToHtml(attribution)
                    }}
                    key={`search-provider-${index}`}
                    className="marker:text-white/50"
                  />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <footer className="flex flex-col gap-1 text-xs text-white/60">
          <span>
            {t(
              "map.extraCreditLinks.disclaimer",
              "Data sources and licensing information provided by the current map and search providers."
            )}
          </span>
        </footer>
      </div>
    </div>,
    container
  );
};

DataAttributionModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  attributions: PropTypes.arrayOf(PropTypes.string).isRequired,
  searchAttributions: PropTypes.arrayOf(PropTypes.string).isRequired
};

export default DataAttributionModal;
