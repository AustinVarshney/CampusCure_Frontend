import type { ThreeElements } from "@react-three/fiber";

// Bridges @react-three/fiber v8 intrinsic element types into React 19's
// React.JSX.IntrinsicElements namespace (this repo pairs react@18 with
// @types/react@19).
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace React {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace JSX {
      // eslint-disable-next-line @typescript-eslint/no-empty-object-type
      interface IntrinsicElements extends ThreeElements {}
    }
  }
}

export {};
