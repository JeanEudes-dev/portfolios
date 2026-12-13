import { Fragment } from "react";

/** Locale strings mark emphasis with *asterisks*. */
function parts(text: string) {
  return text.split("*").map((value, i) => ({ value, strong: i % 2 === 1 }));
}

export function Emphasis({ text }: { text: string }) {
  return parts(text).map(({ value, strong }, i) =>
    strong ? <em className="q" key={i}>{value}</em> : <Fragment key={i}>{value}</Fragment>,
  );
}

/** One element per word, so the scroll code can light them up in order. */
export function Words({ text }: { text: string }) {
  return parts(text).map(({ value, strong }, i) => {
    const Tag = strong ? "em" : "span";
    // Split on plain spaces only: French no-break spaces must stay attached to their word.
    return value.split(/( +)/).map((word, j) =>
      word.trim() ? <Tag className="w" key={`${i}-${j}`}>{word}</Tag> : <Fragment key={`${i}-${j}`}>{word}</Fragment>,
    );
  });
}
