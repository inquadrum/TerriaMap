import { useViewState } from "terriajs/lib/ReactViews/Context";

export const useTerria = () => {
  const viewState = useViewState();
  return viewState.terria;
};
