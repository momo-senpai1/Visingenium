/** Reads a STEP file away from the page, because a large one takes a minute. */
import occt from 'occt-import-js';
import { fromStep, type StepResult } from './model';

self.onmessage = async (e: MessageEvent<{ file: ArrayBuffer; wasm: ArrayBuffer }>) => {
  try {
    const reader = await occt({ wasmBinary: e.data.wasm });
    const model = fromStep(reader.ReadStepFile(new Uint8Array(e.data.file), null) as StepResult);
    self.postMessage({ model });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
