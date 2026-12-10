// Request a whole localized sentence instead of joining English-shaped fragments.
export function MarkedCopy({ text, accent = false }: { text: string; accent?: boolean }) {
  const [start, marked, end] = text.split(/\[([^\]]+)\]/);
  if (!marked) return <>{text}</>;
  return <>{start}{accent ? <span className="gj-title-accent">{marked}</span> : <strong className="gj-copy-highlight">{marked}</strong>}{end}</>;
}
