import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ErrorBoundary from "./components/loading/ErrorBoundary";
import LoadingScreen from "./components/loading/LoadingScreen";
import { ErrorMessage } from "./components/loading/Message";
import "./index.css";

const root = createRoot(document.getElementById("root")!);

root.render(<LoadingScreen />);
import("./App").then(
  ({ default: App }) =>
    root.render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    ),
  () => root.render(<ErrorMessage />),
);
