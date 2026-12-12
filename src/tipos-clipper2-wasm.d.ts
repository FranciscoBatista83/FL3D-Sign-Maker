declare module 'clipper2-wasm' {
  import type { Clipper2ZFactoryFunction } from 'clipper2-wasm/dist/clipper2z';
  export * from 'clipper2-wasm/dist/clipper2z';
  const Clipper2Z: Clipper2ZFactoryFunction;
  export default Clipper2Z;
}
