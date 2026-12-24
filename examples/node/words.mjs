import { openModel, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";

const model = await openModel(data);
for (const word of split(model, "東京に行った")) console.log(word.surface, word.reading, word.base);
// 東京 トウキョウ 東京
// に ニ に
// 行っ イッ 行く
// た タ た
