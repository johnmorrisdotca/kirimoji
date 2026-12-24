import { openModel, read, rubyHtml } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);
console.log(rubyHtml(model, "食べる"));
console.log(read(model, "東京へ行きました。"));
console.log(read(model, "東京へ行きました。", { script: "latin" }));
// <ruby>食<rp>(</rp><rt>た</rt><rp>)</rp></ruby>べる
// とうきょうへいきました。
// tōkyō e ikimashita.
