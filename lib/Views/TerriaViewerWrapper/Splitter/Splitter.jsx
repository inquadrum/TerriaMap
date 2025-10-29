import { runInAction } from "mobx";
import { observer } from "mobx-react";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { GLYPHS, StyledIcon } from "terriajs/lib/Styled/Icon";
import { useViewState } from "terriajs/lib/ReactViews/Context";
import useDragHook from "./dragHook";

const getPosition = (terria) => {
  const canvasWidth = terria.currentViewer.getContainer()?.clientWidth || 0;
  const canvasHeight = terria.currentViewer.getContainer()?.clientHeight || 0;
  return {
    x: terria.splitPosition * canvasWidth,
    y: terria.splitPositionVertical * canvasHeight
  };
};

export const Splitter = observer(({ thumbSize = 48 }) => {
  const viewState = useViewState();
  const { t } = useTranslation();

  const { startDrag, dragUnsubscribe } = useDragHook(viewState);

  const onResize = useCallback(() => {
    const smallChange = viewState.terria.splitPosition < 0.5 ? 0.0001 : -0.0001;
    runInAction(() => {
      viewState.terria.splitPosition += smallChange;
    });
  }, [viewState]);

  useEffect(() => {
    window.addEventListener("resize", onResize);
    return () => {
      dragUnsubscribe();
      window.removeEventListener("resize", onResize);
    };
  }, [onResize, dragUnsubscribe]);

  if (
    !viewState.terria.showSplitter ||
    !viewState.terria.currentViewer.canShowSplitter ||
    !viewState.terria.currentViewer.getContainer()
  ) {
    return null;
  }

  const position = getPosition(viewState.terria);

  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0">
        <div
          className="absolute top-0 bottom-0 w-px"
          style={{
            left: `${position.x}px`,
            backgroundColor: viewState.terria.baseMapContrastColor,
            zIndex: 999
          }}
        />
      </div>
      <button
        className="absolute flex items-center justify-center rounded-full border border-white/40 bg-black/60 text-white shadow-lg transition hover:bg-black/70 focus:outline-none focus:ring-2 focus:ring-white/70 backdrop-blur-sm"
        style={{
          left: `${position.x - thumbSize * 0.5}px`,
          top: `${position.y - thumbSize * 0.5}px`,
          width: `${thumbSize}px`,
          height: `${thumbSize}px`,
          cursor: "ew-resize",
          zIndex: 999
        }}
        onClick={(e) => e.preventDefault()}
        onMouseDown={startDrag}
        onTouchStart={startDrag}
        title={t("splitterTool.title")}
      >
        <StyledIcon
          glyph={GLYPHS.splitter}
          fillColor="white"
          styledWidth="20px"
          styledHeight="20px"
        />
      </button>
    </div>
  );
});

export default Splitter;
