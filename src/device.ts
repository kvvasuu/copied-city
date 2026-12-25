/**
 * Whether the game is played with fingers, on a phone or a tablet. Not by `hover: none`, as Samsung phones say that they
 * can hover. Also in `Loading.css`.
 */
export const IS_TOUCH = matchMedia("(pointer: coarse)").matches;
