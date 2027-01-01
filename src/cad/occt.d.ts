declare module 'occt-import-js' {
  const start: (options: { wasmBinary: ArrayBuffer }) => Promise<{ ReadStepFile: (file: Uint8Array, options: null) => unknown }>;
  export default start;
}
