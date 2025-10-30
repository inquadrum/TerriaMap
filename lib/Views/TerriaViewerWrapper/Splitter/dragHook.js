import { runInAction } from "mobx";
import { useCallback, useEffect } from "react";

// Feature detect support for passive: true in event subscriptions.
// See https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener#Safely_detecting_option_support
let passiveSupported = false;
try {
  const options = Object.defineProperty({}, "passive", {
    get() {
      passiveSupported = true;
      return true;
    }
  });

  const callback = () => null;

  window.addEventListener("test", callback, options);
  window.removeEventListener("test", callback, options);
} catch (_err) {
  passiveSupported = false;
}

const notPassive = passiveSupported ? { passive: false } : false;

export const useDragHook = (viewState) => {
  const drag = useCallback(
    (e) => {
      let clientX;
      let clientY;

      if (e instanceof MouseEvent) {
        clientX = e.clientX;
        clientY = e.clientY;
      } else if (e.targetTouches && e.targetTouches.length > 0) {
        clientX = e.targetTouches.item(0)?.clientX;
        clientY = e.targetTouches.item(0)?.clientY;
      }

      if (clientX === undefined || clientY === undefined) {
        return;
      }

      const viewer = viewState.terria.currentViewer;
      const container = viewer.getContainer();
      const mapRect = container?.getBoundingClientRect();
      if (!mapRect) {
        return;
      }

      let splitFractionX = computeSplitFraction(
        mapRect.left,
        mapRect.right,
        clientX
      );
      let splitFractionY = computeSplitFraction(
        mapRect.top,
        mapRect.bottom,
        clientY
      );

      const minX = 0;
      const maxX = 1;
      const minY = 0.2;
      const maxY = 0.8;

      splitFractionX = Math.min(maxX, Math.max(minX, splitFractionX));
      splitFractionY = Math.min(maxY, Math.max(minY, splitFractionY));

      runInAction(() => {
        viewState.terria.splitPosition = splitFractionX;
        viewState.terria.splitPositionVertical = splitFractionY;
      });

      e.preventDefault();
      e.stopPropagation();
    },
    [viewState]
  );

  const stopDrag = useCallback(
    (e) => {
      removeDragListeners(drag, stopDrag);

      const viewer = viewState.terria.currentViewer;
      viewState.triggerResizeEvent();
      viewer.resumeMapInteraction();

      e.preventDefault();
      e.stopPropagation();
    },
    [drag, viewState]
  );

  const startDrag = useCallback(
    (e) => {
      const viewer = viewState.terria.currentViewer;
      viewer.pauseMapInteraction();

      document.addEventListener("mousemove", drag, notPassive);
      document.addEventListener("touchmove", drag, notPassive);
      document.addEventListener("mouseup", stopDrag, notPassive);
      document.addEventListener("touchend", stopDrag, notPassive);

      if (e?.currentTarget instanceof HTMLElement) {
        e.currentTarget.focus();
      }
      if (
        e instanceof MouseEvent ||
        (typeof TouchEvent !== "undefined" && e instanceof TouchEvent)
      ) {
        e.preventDefault();
      }
      e?.stopPropagation();
    },
    [drag, stopDrag, viewState]
  );

  const dragUnsubscribe = useCallback(() => {
    removeDragListeners(drag, stopDrag);
  }, [drag, stopDrag]);

  useEffect(() => {
    return () => {
      dragUnsubscribe();
    };
  }, [dragUnsubscribe]);

  return { startDrag, dragUnsubscribe };
};

function computeSplitFraction(startBound, endBound, position) {
  const difference = endBound - startBound;
  if (difference <= 0) {
    return 0.5;
  }
  const fraction = (position - startBound) / difference;
  return Math.min(1, Math.max(0, fraction));
}

function removeDragListeners(dragHandler, stopDragHandler) {
  document.removeEventListener("mousemove", dragHandler, notPassive);
  document.removeEventListener("touchmove", dragHandler, notPassive);
  document.removeEventListener("mouseup", stopDragHandler, notPassive);
  document.removeEventListener("touchend", stopDragHandler, notPassive);
}

export default useDragHook;
