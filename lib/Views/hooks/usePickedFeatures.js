import { useEffect, useState } from "react";
import { reaction } from "mobx";

const createSnapshot = (pickedFeatures) => {
  if (!pickedFeatures) {
    return {
      pickedFeatures: undefined,
      features: [],
      isLoading: false,
      error: undefined
    };
  }

  return {
    pickedFeatures,
    features: pickedFeatures.features?.slice() ?? [],
    isLoading: pickedFeatures.isLoading ?? false,
    error: pickedFeatures.error
  };
};

export const usePickedFeatures = (terria) => {
  const [state, setState] = useState(() =>
    createSnapshot(terria?.pickedFeatures)
  );

  useEffect(() => {
    if (!terria) {
      setState(createSnapshot());
      return;
    }

    const disposeReaction = reaction(
      () => createSnapshot(terria.pickedFeatures),
      (snapshot) => {
        setState(snapshot);
      },
      { fireImmediately: true }
    );

    return () => disposeReaction();
  }, [terria]);

  return state;
};

export default usePickedFeatures;
