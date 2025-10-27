import globeGif from "../Styles/globe.gif";
import Styles from "./loader.module.css";

export const Loader = () => {
  return (
    <div
      className={Styles.loaderUi}
      style={{
        backgroundColor: "#383F4D"
      }}
    >
      <img src={globeGif} />
    </div>
  );
};
