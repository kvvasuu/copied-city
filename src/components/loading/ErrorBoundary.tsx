import { Component, type ReactNode } from "react";
import { ErrorMessage } from "./Message";

/** Shows a message in place of the game after an error, also in a model that didn't load or in a frame. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError = () => ({ failed: true });

  render() {
    return this.state.failed ? <ErrorMessage /> : this.props.children;
  }
}
