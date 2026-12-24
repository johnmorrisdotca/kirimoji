import { loadModel, type Model } from "./model.js";

/**
 * Opens a model as the package ships it: the text of a model module, or the bytes of a `.bin.gz` file, compressed or
 * already decompressed by the server.
 *
 * @example
 * ```ts
 * const { default: data } = await import("@johnmorrisdotca/kirimoji/models/m");
 * const model = await openModel(data);
 * ```
 */
export async function openModel(data: string | ArrayBuffer | Uint8Array): Promise<Model> {
  let bytes: Uint8Array<ArrayBuffer>;
  if (typeof data === "string") {
    const binary = atob(data);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  } else {
    bytes = new Uint8Array(data as ArrayBuffer);
  }
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream !== "function") {
      throw new Error("No DecompressionStream here: give openModel the model already decompressed.");
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return loadModel(bytes);
}
