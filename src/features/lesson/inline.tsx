/** Plain text with `code` and *emphasis*, for short strings such as quiz options. */
export function Inline({ children }: { children: string }) {
  return children.split(/(`[^`]+`|\*[^*\s][^*]*\*)/g).map((part, i) =>
    part.startsWith("`") && part.length > 2 ? (
      <code key={i} className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.86em]">{part.slice(1, -1)}</code>
    ) : /^\*.+\*$/.test(part) ? (
      <em key={i}>{part.slice(1, -1)}</em>
    ) : (
      part
    ),
  );
}
