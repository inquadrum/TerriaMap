import PropTypes from "prop-types";
import { useEffect, useMemo, useState, useCallback } from "react";
import { observer } from "mobx-react";
import JulianDate from "terriajs-cesium/Source/Core/JulianDate";
import getFeatureProperties from "terriajs/lib/ReactViews/FeatureInfo/getFeatureProperties";

const MAX_PROPERTY_ROWS = 8;

const getFeatureKey = (feature, index) =>
  `${feature?.id ?? feature?.name ?? "feature"}-${index}`;

const getFeatureName = (feature, index) =>
  feature?.name || feature?.id || `Feature ${index + 1}`;

const extractDescriptionHtml = (feature, currentTime) => {
  const description = feature?.description;
  if (!description) return undefined;

  if (typeof description === "string") {
    return description;
  }

  if (typeof description.getValue === "function") {
    const value = description.getValue(currentTime ?? JulianDate.now());
    if (!value) {
      return undefined;
    }

    if (typeof value === "string") {
      return value;
    }

    if (typeof value === "object") {
      if (typeof value.html === "string") {
        return value.html;
      }
      if (typeof value.text === "string") {
        const escaped = value.text
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
        return `<p>${escaped}</p>`;
      }
    }
  }

  return undefined;
};

const formatPropertyValue = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch (error) {
      console.warn("Unable to stringify feature property", error);
      return "";
    }
  }

  return String(value);
};

const FeatureItem = ({ feature, isExpanded, onToggle, index, currentTime }) => {
  const descriptionHtml = useMemo(
    () => extractDescriptionHtml(feature, currentTime),
    [feature, currentTime]
  );

  const properties = useMemo(() => {
    const result = getFeatureProperties(
      feature,
      currentTime ?? JulianDate.now()
    );

    if (!result) return [];
    return Object.entries(result).map(([key, value]) => ({
      key,
      value: formatPropertyValue(value)
    }));
  }, [feature, currentTime]);

  const visibleProperties = properties.slice(0, MAX_PROPERTY_ROWS);
  const hasExtraProperties = properties.length > MAX_PROPERTY_ROWS;

  return (
    <li className="border-b border-gray-200 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-gray-900 hover:bg-gray-100"
      >
        <span className="flex-1 truncate">
          {getFeatureName(feature, index)}
        </span>
        <span className="text-xs text-gray-500">{isExpanded ? "▲" : "▼"}</span>
      </button>

      {isExpanded ? (
        <div className="px-4 pb-4 text-sm text-gray-700">
          {descriptionHtml ? (
            <div
              className="prose prose-sm max-w-none text-gray-800"
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          ) : null}

          {!descriptionHtml && visibleProperties.length === 0 ? (
            <p className="text-gray-500">No additional information.</p>
          ) : null}

          {visibleProperties.length > 0 ? (
            <dl className="mt-3 space-y-2">
              {visibleProperties.map(({ key, value }) => (
                <div key={key}>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {key}
                  </dt>
                  <dd className="text-sm text-gray-800">{value}</dd>
                </div>
              ))}
              {hasExtraProperties ? (
                <div className="text-xs text-gray-500">
                  +{properties.length - MAX_PROPERTY_ROWS} more properties not
                  shown
                </div>
              ) : null}
            </dl>
          ) : null}
        </div>
      ) : null}
    </li>
  );
};

FeatureItem.propTypes = {
  feature: PropTypes.object.isRequired,
  isExpanded: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  index: PropTypes.number.isRequired,
  currentTime: PropTypes.object
};

export const FeatureInfoPopup = observer(
  ({
    viewState,
    features,
    isVisible,
    isLoading,
    error,
    onClose,
    onSelectFeature
  }) => {
    const terria = viewState?.terria;
    const currentTime = terria?.timelineClock?.currentTime ?? JulianDate.now();

    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => {
      if (!features || features.length === 0) {
        setExpandedId(null);
        if (onSelectFeature) {
          onSelectFeature(undefined);
        }
        return;
      }

      if (features.length === 1) {
        const feature = features[0];
        const key = getFeatureKey(feature, 0);
        setExpandedId(key);
        if (onSelectFeature) {
          onSelectFeature(feature);
        }
        return;
      }

      setExpandedId(null);
      if (onSelectFeature) {
        onSelectFeature(undefined);
      }
    }, [features, onSelectFeature]);

    const handleToggle = useCallback(
      (feature, index) => {
        const key = getFeatureKey(feature, index);
        setExpandedId((current) => {
          const next = current === key ? null : key;
          if (onSelectFeature) {
            onSelectFeature(next ? feature : undefined);
          }
          return next;
        });
      },
      [onSelectFeature]
    );

    if (!isVisible) {
      return null;
    }

    const showEmptyState =
      !isLoading && (!features || features.length === 0) && !error;

    return (
      <div className="flex w-96 max-w-full flex-col rounded-lg border border-gray-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <span className="text-sm font-semibold uppercase tracking-wide text-gray-700">
            Feature Info
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-medium text-gray-500 hover:text-gray-900"
          >
            Close
          </button>
        </div>

        {isLoading ? (
          <div className="px-4 py-3 text-sm text-gray-500">Loading…</div>
        ) : null}

        {error ? (
          <div className="px-4 py-3 text-sm text-red-600">
            {error || "Unable to load feature information."}
          </div>
        ) : null}

        {showEmptyState ? (
          <div className="px-4 py-3 text-sm text-gray-500">
            No feature information at this location.
          </div>
        ) : null}

        {features && features.length > 0 ? (
          <ul className="divide-y divide-gray-200">
            {features.map((feature, index) => (
              <FeatureItem
                key={getFeatureKey(feature, index)}
                feature={feature}
                index={index}
                currentTime={currentTime}
                isExpanded={
                  expandedId === getFeatureKey(feature, index) ||
                  (features.length === 1 && !expandedId)
                }
                onToggle={() => handleToggle(feature, index)}
              />
            ))}
          </ul>
        ) : null}
      </div>
    );
  }
);

FeatureInfoPopup.propTypes = {
  viewState: PropTypes.object.isRequired,
  features: PropTypes.array,
  isVisible: PropTypes.bool,
  isLoading: PropTypes.bool,
  error: PropTypes.string,
  onClose: PropTypes.func,
  onSelectFeature: PropTypes.func
};

FeatureInfoPopup.defaultProps = {
  isVisible: true,
  isLoading: false,
  error: undefined,
  onClose: () => {},
  onSelectFeature: undefined
};

export default FeatureInfoPopup;
