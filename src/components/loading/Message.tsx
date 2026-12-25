import { useState } from "react";
import "./Loading.css";
import Wordmark from "./Wordmark";

interface MessageProps {
  title: string;
  /** Each on its own line. */
  lines: string[];
}

/** Stands in for the game when it can't run. Looks like the loading screen. */
function Message({ title, lines }: MessageProps) {
  return (
    <div className="loading message">
      <Wordmark />
      <header>
        <h1>{title}</h1>
      </header>
      <div className="steps">{lines.join("\n")}</div>
      <button onClick={() => location.reload()}>Reload</button>
    </div>
  );
}

/** Without WebGPU the game draws with WebGL 2, so it's enough to ask for that. */
const canDraw = () => !!document.createElement("canvas").getContext("webgl2");

export function ErrorMessage() {
  const [supported] = useState(canDraw);

  return supported ? (
    <Message title="System error" lines={["Something went wrong.", "Check the connection and reload the page."]} />
  ) : (
    <Message
      title="Not supported"
      lines={["This browser can't draw the game.", "Update it, or turn on hardware acceleration in its settings."]}
    />
  );
}
