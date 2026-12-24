import { type Model, split, type Word } from "@johnmorrisdotca/kirimoji";

export const nouns = (model: Model, text: string): Word[] =>
  split(model, text, { units: "long" }).filter((word) => word.pos.startsWith("名詞"));
