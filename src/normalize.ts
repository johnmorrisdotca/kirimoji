/**
 * The text as the dictionary writes it, and where each character of it came from. UniDic writes Latin letters and
 * digits full width and katakana full width; text in the wild has both widths.
 */
export interface Normalized {
  readonly text: string;
  /** `at[i]` is the offset in the original text of character `i`; `at[text.length]` is the original length. */
  readonly at: Int32Array;
}

const halfKana = "｡｢｣､･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
const fullKana =
  "。「」、・ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン";
const voiceable = "カキクケコサシスセソタチツテトハヒフヘホ";

export function normalize(input: string): Normalized {
  const at = new Int32Array(input.length + 1);
  let text = "";
  let size = 0;
  for (let i = 0; i < input.length; i++) {
    let code = input.charCodeAt(i);
    const from = i;
    if (code >= 0x21 && code <= 0x7e) code += 0xfee0;
    else if (code >= 0xff61 && code <= 0xff9d) {
      let c = fullKana[halfKana.indexOf(input[i] as string)] as string;
      const mark = input[i + 1];
      if (mark === "ﾞ" && (voiceable.includes(c) || c === "ウ")) {
        c = c === "ウ" ? "ヴ" : String.fromCharCode(c.charCodeAt(0) + 1);
        i++;
      } else if (mark === "ﾟ" && "ハヒフヘホ".includes(c)) {
        c = String.fromCharCode(c.charCodeAt(0) + 2);
        i++;
      }
      code = c.charCodeAt(0);
    }
    at[size++] = from;
    text += String.fromCharCode(code);
  }
  at[size] = input.length;
  return { text, at: at.subarray(0, size + 1) };
}
