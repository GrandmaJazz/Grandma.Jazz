import { useEffect, useRef, useState } from "react";
import type { FamilyMember } from "../lib/mockData";

const combiningMarks = new RegExp("\\p{M}", "gu");
const normalise = (value: string) => value.normalize("NFKD").replace(combiningMarks, "").toLowerCase().trim().replace(/\s+/g, " ");

export function FindFamilyBrick({ members, selected, onReveal, onClose, onSave, onEdit, saving, notice }: {
  members: readonly FamilyMember[];
  selected: FamilyMember | null;
  onReveal: (member: FamilyMember) => void;
  onClose: () => void;
  onSave: () => void;
  onEdit: () => void;
  saving: boolean;
  notice: string;
}) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (selected) result.current?.focus({ preventScroll: true });
    else field.current?.focus({ preventScroll: true });
  }, [selected?.id]);
  const matches = query ? members.filter(({ title, name }) => {
    return normalise(name).includes(query) || normalise(`${title} ${name}`).includes(query);
  }) : [];

  return <section className="family-brick-finder" aria-label="Find a brick on the Family Wall">
    {selected ? <>
      <h2 ref={result} tabIndex={-1}>{selected.title} {selected.name}</h2>
      <p>On the Family Wall. Save this brick or verify ownership to change its title.</p>
      <div className="family-finder-actions">
        <button type="button" className="gj-cta gj-cta--quiet" disabled={saving} onClick={onSave}>{saving ? "Saving…" : "Save brick"}</button>
        <button type="button" className="gj-cta gj-cta--quiet" onClick={onEdit}>Change title</button>
        <button type="button" className="family-access-link" onClick={onClose}>Back to browsing</button>
      </div>
      {notice && <p role="status">{notice}</p>}
    </> : <>
      <form onSubmit={event => {
        event.preventDefault();
        const search = normalise(input);
        if (search.includes("@")) { setQuery(""); return; }
        setQuery(search);
        const exact = members.filter(({ title, name }) => normalise(name) === search || normalise(`${title} ${name}`) === search);
        if (exact.length === 1) onReveal(exact[0]);
      }}>
        <label htmlFor="family-brick-query">Nickname or title and nickname</label>
        <div className="family-finder-actions">
          <input ref={field} id="family-brick-query" type="search" maxLength={60} autoComplete="off" value={input}
            onChange={event => { setInput(event.target.value); setQuery(""); }} />
          <button type="submit" className="gj-cta gj-cta--quiet" disabled={!input.trim() || input.includes("@")}>Find brick</button>
        </div>
      </form>
      {input.includes("@") && <p role="status">Use the public nickname shown on the Wall.</p>}
      {query && <p role="status">{matches.length ? "Choose a brick to reveal it on the Wall." : "No bricks found. Try the nickname as it appears on the Wall."}</p>}
      {query && matches.length > 0 && <ul className="family-brick-matches">
        {matches.slice(0, 12).map(member => <li key={member.id}>
          <button type="button" className="family-access-link" onClick={() => onReveal(member)}>{member.title} {member.name}{member.joinedMonth ? ` · ${member.joinedMonth}` : ""}</button>
        </li>)}
        {matches.length > 12 && <li>Enter the title and nickname to narrow your search.</li>}
      </ul>}
      <button type="button" className="family-access-link" onClick={onClose}>Back to browsing</button>
    </>}
  </section>;
}
