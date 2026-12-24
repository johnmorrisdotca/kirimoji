const { openModel, rubyHtml } = await import("@johnmorrisdotca/kirimoji");
const { default: data } = await import("@johnmorrisdotca/kirimoji/models/m");

const model = await openModel(data);
document.querySelector("#out").innerHTML = rubyHtml(model, "東京へ行く");
