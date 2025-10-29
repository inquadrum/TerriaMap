import PropTypes from "prop-types";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import parseCustomHtmlToReact from "terriajs/lib/ReactViews/Custom/parseCustomHtmlToReact";
import { parseCustomMarkdownToReactWithOptions } from "terriajs/lib/ReactViews/Custom/parseCustomMarkdownToReact";

const DEFAULT_CONTAINER_ID = "map-data-attribution";
const FOCUSABLE_SELECTORS = [
  'a[href]:not([tabindex="-1"])',
  'area[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]'
].join(",");

const isFocusableElement = (element) => {
  if (!(element instanceof HTMLElement)) {
    return false;
  }

  if (element.getAttribute("aria-hidden") === "true") {
    return false;
  }

  if (element.tabIndex === -1) {
    return false;
  }

  if ("disabled" in element && element.disabled) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  const isVisible = rect.height > 0 || rect.width > 0;

  if (!isVisible) {
    return false;
  }

  const style =
    typeof window !== "undefined"
      ? window.getComputedStyle(element)
      : { visibility: "visible" };
  return style.visibility !== "hidden";
};

const getFocusableElements = (container) => {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTORS)).filter(
    (element) => isFocusableElement(element)
  );
};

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
  const dialogRef = useRef(null);
  const previouslyFocusedElementRef = useRef(null);

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") {
      return undefined;
    }

    const dialogElement = dialogRef.current;
    if (!dialogElement) {
      return undefined;
    }

    const activeElement = document.activeElement;
    previouslyFocusedElementRef.current =
      activeElement instanceof HTMLElement ? activeElement : null;

    const focusableElements = getFocusableElements(dialogElement);

    const elementToFocus =
      focusableElements[0] instanceof HTMLElement
        ? focusableElements[0]
        : dialogElement;
    if (typeof elementToFocus?.focus === "function") {
      elementToFocus.focus();
    }

    return () => {
      const previouslyFocusedElement = previouslyFocusedElementRef.current;
      if (typeof previouslyFocusedElement?.focus === "function") {
        previouslyFocusedElement.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") {
      return undefined;
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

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

  const handleKeyDown = (event) => {
    if (event.key !== "Tab" || !dialogRef.current) {
      return;
    }

    const dialogElement = dialogRef.current;
    const focusableElements = getFocusableElements(dialogElement);

    if (focusableElements.length === 0) {
      event.preventDefault();
      dialogElement.focus();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    const activeElement = document.activeElement;
    const isShiftPressed = event.shiftKey;

    if (isShiftPressed) {
      if (
        activeElement === firstElement ||
        !dialogElement.contains(activeElement)
      ) {
        event.preventDefault();
        lastElement.focus();
      }
    } else if (
      activeElement === lastElement ||
      !dialogElement.contains(activeElement)
    ) {
      event.preventDefault();
      firstElement.focus();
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
        tabIndex={-1}
        ref={dialogRef}
        onKeyDown={handleKeyDown}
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
                  key={`data-provider-${index}`}
                  className="rounded bg-white/5 px-3 py-2"
                >
                  {parseCustomHtmlToReact(attribution)}
                </li>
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
                    key={`search-provider-${index}`}
                    className="marker:text-white/50"
                  >
                    {parseCustomMarkdownToReactWithOptions(attribution, {
                      inline: true
                    })}
                  </li>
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
