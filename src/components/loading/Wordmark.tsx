import Logo from "./Logo";

/** The logo of pmndrs behind what is drawn without the game. */
export default function Wordmark() {
  return (
    <div className="wordmark">
      <Logo />
      <div>
        pmndrs
        <small>Open source developer collective</small>
      </div>
    </div>
  );
}
