import type { UseGLTFOptions } from "@react-three/drei";
import { DRACO_GLTF_CONFIG, DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

// The decoder that comes with three, from the same server as the game. Fetched at once, not after the first model
const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
draco.preload();

/** For `useGLTF`, so that drei doesn't fetch its own decoder from Google's servers. */
export const GLTF_OPTIONS: UseGLTFOptions = { draco: false, extendLoader: (loader) => loader.setDRACOLoader(draco) };
