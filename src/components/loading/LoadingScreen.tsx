import type { Ref } from "react";
import "./Loading.css";
import Wordmark from "./Wordmark";

interface LoadingScreenProps {
  /** Fades it out. */
  done?: boolean;
  onFadedOut?: () => void;
  /** Where the steps that are done go. */
  stepsRef?: Ref<HTMLDivElement>;
}

/** Without anything from the game, so it can show up before the game is downloaded. */
export default function LoadingScreen({ done = false, onFadedOut, stepsRef }: LoadingScreenProps) {
  return (
    <div className={done ? "loading done" : "loading"} onTransitionEnd={onFadedOut}>
      <Wordmark />
      <header>
        <h1>Loading</h1>
        <div className="booting">- building the city</div>
      </header>
      <div ref={stepsRef} className="steps" />
      <svg className="rings" viewBox="-26 -26 52 52">
        <circle r="23.5" strokeWidth="2" />
        <circle className="ring" cx="-1.3" cy="-1.3" r="15.5" strokeWidth="7.5" />
        <circle className="disc" r="9" />
      </svg>
    </div>
  );
}
