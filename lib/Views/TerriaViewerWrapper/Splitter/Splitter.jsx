import { runInAction } from "mobx";
import { observer } from "mobx-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { GLYPHS, StyledIcon } from "terriajs/lib/Styled/Icon";
import { useViewState } from "terriajs/lib/ReactViews/Context";
import useDragHook from "./dragHook";

const HORIZONTAL_MIN = 0;
const HORIZONTAL_MAX = 1;
const VERTICAL_MIN = 0.2;
const VERTICAL_MAX = 0.8;
const KEYBOARD_STEP = 0.02;
const KEYBOARD_STEP_ACCELERATED = 0.1;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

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

  const [, forceRender] = useState(0);

  const onResize = useCallback(() => {
    forceRender((tick) => tick + 1);
  }, [forceRender]);

  const handleKeyDown = useCallback(
    (e) => {
      const { key } = e;
      if (
        key !== "ArrowLeft" &&
        key !== "ArrowRight" &&
        key !== "ArrowUp" &&
        key !== "ArrowDown"
      ) {
        return;
      }

      e.preventDefault();

      const horizontalStep = e.shiftKey
        ? KEYBOARD_STEP_ACCELERATED
        : KEYBOARD_STEP;
      const verticalStep = e.shiftKey
        ? KEYBOARD_STEP_ACCELERATED
        : KEYBOARD_STEP;

      runInAction(() => {
        if (key === "ArrowLeft") {
          viewState.terria.splitPosition = clamp(
            viewState.terria.splitPosition - horizontalStep,
            HORIZONTAL_MIN,
            HORIZONTAL_MAX
          );
        } else if (key === "ArrowRight") {
          viewState.terria.splitPosition = clamp(
            viewState.terria.splitPosition + horizontalStep,
            HORIZONTAL_MIN,
            HORIZONTAL_MAX
          );
        } else if (key === "ArrowUp") {
          viewState.terria.splitPositionVertical = clamp(
            viewState.terria.splitPositionVertical - verticalStep,
            VERTICAL_MIN,
            VERTICAL_MAX
          );
        } else if (key === "ArrowDown") {
          viewState.terria.splitPositionVertical = clamp(
            viewState.terria.splitPositionVertical + verticalStep,
            VERTICAL_MIN,
            VERTICAL_MAX
          );
        }
      });
      viewState.triggerResizeEvent();
    },
    [viewState]
  );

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
        className="absolute flex items-center justify-center rounded-full border border-white/40 bg-black/60 text-white shadow-lg transition hover:bg-black/70 focus:ring-2 focus:ring-white/70 backdrop-blur-sm"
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
        onKeyDown={handleKeyDown}
        type="button"
        tabIndex={0}
        aria-label={t("splitterTool.title")}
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
