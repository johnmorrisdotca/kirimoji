// The obvious way: every substring that is a word is a node, and the cheapest path is found by trying, for each
// node, every node that ends where it starts. No trie, no flat arrays.
export interface SlowWord {
  surface: string;
  previous: number;
  next: number;
  cost: number;
}

export function cheapest(
  text: string,
  words: readonly SlowWord[],
  costs: Int16Array,
  nextCount: number,
  unknown: { cost: number; previous: number; next: number },
  /** Only these cuts, to price the cut another implementation chose. */
  cuts?: ReadonlySet<string>,
): number {
  const memo = new Map<number, Map<number, number>>();
  /** For each class a path can end in at `end`, its cost. */
  const paths = (end: number): Map<number, number> => {
    if (end === 0) return new Map([[0, 0]]);
    const known = memo.get(end);
    if (known) return known;
    const out = new Map<number, number>();
    for (let start = 0; start < end; start++) {
      if (cuts && !cuts.has(`${start} ${end}`)) continue;
      const piece = text.slice(start, end);
      let nodes: { previous: number; next: number; cost: number }[] = words.filter((word) => word.surface === piece);
      // A run of symbols the dictionary may not have is offered whole: here, from any place to the end of the text.
      if (end === text.length) nodes = [...nodes, unknown];
      for (const node of nodes) {
        for (const [previous, total] of paths(start)) {
          const reached = total + (costs[previous * nextCount + node.next] as number) + node.cost;
          if (reached < (out.get(node.previous) ?? Number.POSITIVE_INFINITY)) out.set(node.previous, reached);
        }
      }
    }
    memo.set(end, out);
    return out;
  };
  let best = Number.POSITIVE_INFINITY;
  for (const [previous, total] of paths(text.length)) {
    best = Math.min(best, total + (costs[previous * nextCount] as number));
  }
  return best;
}
