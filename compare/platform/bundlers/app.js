// The same program for every bundler and for the plain page.
import { openModel, split } from "@johnmorrisdotca/kirimoji";

async function main() {
  const { default: data } = await import("@johnmorrisdotca/kirimoji/models/m");
  const model = await openModel(data);
  document.body.textContent = split(model, "東京に行った").map((word) => word.surface).join("|");
}
main();
