import { useEffect, useRef } from "react";
import { useViewState } from "terriajs/lib/ReactViews/Context";
import { Splitter } from "./Splitter/Splitter";

export const TerriaViewerWrapper = () => {
  const viewState = useViewState();
  const containerRef = useRef(null);

  useEffect(() => {
    if (viewState.terria.mainViewer.attached) {
      viewState.terria.mainViewer.detach();
    }
    if (containerRef.current) {
      viewState.terria.mainViewer.attach(containerRef.current);
    }

    return () => {
      viewState.terria.mainViewer.detach();
    };
  }, [viewState]);

  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0 flex w-full items-center justify-center text-center text-black sm:text-white"
        style={{ height: "25%" }}
      >
        Loading the map, please wait...
      </div>
      <Splitter />
      <div
        id="cesiumContainer"
        className="absolute inset-0 cursor-auto"
        ref={containerRef}
      />
    </div>
  );
};

export default TerriaViewerWrapper;
