import { observer } from "mobx-react";
import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./global.css";
import "./leaflet.css";
import { Loader } from "./Loader";
import { terriaStore } from "./terriaStore";
import { ViewStateProvider } from "terriajs/lib/ReactViews/Context/ViewStateContext";

// Lazy load the entire TerriaUserInterface component
const LazyTerriaUserInterface = React.lazy(() =>
  import("./UserInterface").then((module) => ({
    default: module.TerriaUserInterface
  }))
);

const Root = observer(() => {
  const { terria, viewState, status } = terriaStore;

  if (status === "loading") {
    return <Loader />;
  }

  return (
    <Suspense fallback={<Loader />}>
      {terria && viewState ? (
        <ViewStateProvider viewState={viewState}>
          <LazyTerriaUserInterface />
        </ViewStateProvider>
      ) : (
        <Loader />
      )}
    </Suspense>
  );
});

export const renderUi = () => {
  const container = document.getElementById("ui");
  if (!container) {
    console.error("Container element with id 'ui' not found.");
    return;
  }

  const root = createRoot(container);
  root.render(<Root />);
};
