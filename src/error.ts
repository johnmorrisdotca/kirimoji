/**
 * What went wrong: `code` says which, so that a page can tell a wrong model from a wrong argument.
 *
 * - `not-a-model`: the data is no model of this format.
 * - `model-cut-short`: part of the file is missing, or something was added to it.
 * - `model-newer`: a later version of the package made the model.
 * - `model-damaged`: the file is whole and its contents have changed.
 * - `no-decompression`: the model is compressed and this runtime cannot decompress it.
 * - `bad-argument`: a function was given something it does not take.
 *
 * @example
 * ```ts
 * import { type ErrorCode, KirimojiError } from "@johnmorrisdotca/kirimoji";
 *
 * const code: ErrorCode = new KirimojiError("bad-argument", "a number is no text").code;
 * console.log(code); // bad-argument
 * ```
 */
export type ErrorCode =
  | "not-a-model"
  | "model-cut-short"
  | "model-newer"
  | "model-damaged"
  | "no-decompression"
  | "bad-argument";

/**
 * Every error this package raises itself.
 *
 * @param code - What went wrong, as a short fixed word.
 * @param message - What went wrong, for a person; "kirimoji: " is put before it.
 *
 * @example
 * ```ts
 * import { KirimojiError, readModel } from "@johnmorrisdotca/kirimoji";
 *
 * try {
 *   readModel(new Uint8Array(10));
 * } catch (error) {
 *   console.log(error instanceof KirimojiError && error.code); // not-a-model
 * }
 * ```
 */
export class KirimojiError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(`kirimoji: ${message}`);
    this.name = "KirimojiError";
    this.code = code;
  }
}
