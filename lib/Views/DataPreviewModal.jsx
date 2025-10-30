import PropTypes from "prop-types";
import { untracked } from "mobx";
import { useEffect, useId, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { getName } from "terriajs/lib/ModelMixins/CatalogMemberMixin";
import { parseCustomMarkdownToReactWithOptions } from "terriajs/lib/ReactViews/Custom/parseCustomMarkdownToReact";

const DEFAULT_CONTAINER_ID = "map-data-preview";
const FOCUSABLE_SELECTORS = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])'
].join(",");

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

const getFocusableElements = (container) => {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTORS)).filter(
    (el) => {
      if (!(el instanceof HTMLElement)) {
        return false;
      }
      if (el.tabIndex === -1) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      const visible = rect.height > 0 || rect.width > 0;
      if (!visible) {
        return false;
      }
      const style = window.getComputedStyle(el);
      return style.visibility !== "hidden" && style.display !== "none";
    }
  );
};

const InfoBlock = ({ heading, children }) => {
  if (!children) {
    return null;
  }
  return (
    <section className="mb-6">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/70">
        {heading}
      </h3>
      <div className="prose prose-invert max-w-none text-sm text-white/90">
        {children}
      </div>
    </section>
  );
};

InfoBlock.propTypes = {
  heading: PropTypes.string.isRequired,
  children: PropTypes.node
};

const DataPreviewModal = ({ isOpen, onClose, catalogItem, title }) => {
  const titleId = useId();
  const dialogRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const snapshot = useMemo(() => {
    if (!catalogItem) {
      return {
        name: "Data",
        type: undefined,
        descriptionNode: null,
        dataSourceMetadataNode: null,
        serviceMetadataNode: null,
        dataUrl: undefined,
        infoSections: []
      };
    }
    return untracked(() => ({
      name: getName(catalogItem) ?? catalogItem?.name ?? "Data",
      type: catalogItem?.type,
      descriptionNode: parseCustomMarkdownToReactWithOptions(
        catalogItem?.description,
        { catalogItem }
      ),
      dataSourceMetadataNode: parseCustomMarkdownToReactWithOptions(
        catalogItem?.dataSourceMetadata,
        { catalogItem }
      ),
      serviceMetadataNode: parseCustomMarkdownToReactWithOptions(
        catalogItem?.serviceMetadata,
        { catalogItem }
      ),
      dataUrl: catalogItem?.dataUrl ?? catalogItem?.metadataUrl,
      infoSections: (catalogItem?.info ?? []).map((section) => ({
        name: section?.name,
        contentNode: parseCustomMarkdownToReactWithOptions(section?.content, {
          catalogItem
        }),
        show: section?.show ?? false
      }))
    }));
  }, [catalogItem]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const active = document.activeElement;
    if (active instanceof HTMLElement) {
      previouslyFocusedRef.current = active;
    }
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }
    const focusable = getFocusableElements(dialog);
    const initialTarget =
      focusable[0] instanceof HTMLElement ? focusable[0] : dialog;
    initialTarget.focus({ preventScroll: true });

    return () => {
      const prev = previouslyFocusedRef.current;
      if (prev && typeof prev.focus === "function") {
        prev.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) {
          event.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !catalogItem) {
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

  const displayName = snapshot.name;
  const descriptionNode = snapshot.descriptionNode;
  const dataSourceMetadataNode = snapshot.dataSourceMetadataNode;
  const serviceMetadataNode = snapshot.serviceMetadataNode;
  const dataUrl = snapshot.dataUrl;
  const infoSections = snapshot.infoSections;

  const titleToRender = title ?? `${displayName}`;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      role="presentation"
      onMouseDown={handleBackdropClick}
      onTouchStart={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[90vh] w-[min(720px,90vw)] overflow-hidden rounded-2xl border border-white/10 bg-black/90 text-white shadow-2xl backdrop-blur"
        onMouseDown={(event) => event.stopPropagation()}
        onTouchStart={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-white">
              {titleToRender}
            </h2>
            {catalogItem?.type ? (
              <p className="mt-1 text-xs uppercase tracking-wide text-white/60">
                {catalogItem.type}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="ml-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/70"
            onClick={onClose}
            aria-label="Close preview"
          >
            ×
          </button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4 text-sm text-white/90">
          <InfoBlock heading="Description">{descriptionNode}</InfoBlock>

          {dataUrl ? (
            <section className="mb-6">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/70">
                Data URL
              </h3>
              <a
                href={dataUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-emerald-300 transition hover:underline"
              >
                {dataUrl}
              </a>
            </section>
          ) : null}

          <InfoBlock heading="Data Source Metadata">
            {dataSourceMetadataNode}
          </InfoBlock>

          <InfoBlock heading="Service Metadata">
            {serviceMetadataNode}
          </InfoBlock>

          {infoSections.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-white/70">
                Additional Information
              </h3>
              <div className="space-y-3">
                {infoSections.map((section, index) => (
                  <details
                    key={`${section.name ?? "section"}-${index}`}
                    className="rounded border border-white/10 bg-white/5"
                    open={section.show}
                  >
                    <summary className="cursor-pointer select-none px-3 py-2 text-sm font-medium text-white/80">
                      {section.name ?? `Section ${index + 1}`}
                    </summary>
                    <div className="prose prose-invert max-w-none px-3 pb-3 text-sm">
                      {section.contentNode}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          {!descriptionNode &&
          !dataUrl &&
          !dataSourceMetadataNode &&
          !serviceMetadataNode &&
          infoSections.length === 0 ? (
            <div className="rounded border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-white/70">
              No additional metadata is available for this catalog item.
            </div>
          ) : null}
        </div>
        <footer className="flex items-center justify-end border-t border-white/10 px-5 py-3">
          <button
            type="button"
            className="rounded bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white/70"
            onClick={onClose}
          >
            Close
          </button>
        </footer>
      </div>
    </div>,
    container
  );
};

DataPreviewModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  catalogItem: PropTypes.object,
  title: PropTypes.string
};

export default DataPreviewModal;
