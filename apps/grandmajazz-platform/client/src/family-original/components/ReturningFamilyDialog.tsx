import { useEffect, useRef, useState, type FormEvent } from "react";
import { Badge } from "./Brick";
import { TITLES, type FamilyMember } from "../lib/mockData";
import { FamilyAccessError, sendFamilyAccessLink, updateFamilyTitle, verifyFamilyAccessLink } from "../lib/memberAccess";
import "./returning-family.css";

export type FamilyDialogMode =
  | { kind: "request"; email?: string }
  | { kind: "verify"; token: string }
  | { kind: "title"; member: FamilyMember };

export function ReturningFamilyDialog({ mode, onClose, onOpened, onChanged, onExpired, onStale, onRequest }: {
  mode: FamilyDialogMode;
  onClose: () => void;
  onOpened: (member: FamilyMember) => void;
  onChanged: (member: FamilyMember) => void;
  onExpired: () => void;
  onStale: () => Promise<void>;
  onRequest: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null), locked = useRef(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [email, setEmail] = useState(mode.kind === "request" ? mode.email ?? "" : "");
  const [sent, setSent] = useState(false), [remember, setRemember] = useState(false);
  const [title, setTitle] = useState(mode.kind === "title" ? mode.member.title : "");
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    locked.current = true;
    setBusy(true); setError("");
    try {
      if (mode.kind === "request") { await sendFamilyAccessLink(email.trim()); setSent(true); }
      else if (mode.kind === "verify") onOpened((await verifyFamilyAccessLink(mode.token, remember)).member);
      else onChanged((await updateFamilyTitle(title, mode.member.title)).member);
    } catch (err) {
      if (err instanceof FamilyAccessError && err.code === "family_session_expired") onExpired();
      else if (err instanceof FamilyAccessError && err.code === "family_title_changed") {
        try { await onStale(); } catch { setError("Couldn’t refresh your brick. Please try again."); }
      } else setError(err instanceof FamilyAccessError ? err.message : "Something went wrong. Please try again.");
    } finally { locked.current = false; setBusy(false); }
  }
  return (
    <dialog ref={dialog} className="family-return-dialog" aria-labelledby="family-return-heading"
      onCancel={event => { event.preventDefault(); if (!locked.current) onClose(); }}>
      <form onSubmit={submit}>
        <h2 id="family-return-heading">{mode.kind === "title" ? "Still “" + mode.member.title + "”? " : mode.kind === "verify" ? "Welcome back." : "Already part of the Family?"}</h2>
        {mode.kind === "request" && (sent ? <p role="status">If that email belongs to one Family brick, a private link is on its way. It expires in 15 minutes. If you don’t see it, check spam or ask us at the café.</p> : <>
          <p>Use the email you joined with. We’ll send a private link to find your existing brick, not create a new one.</p>
          <label>Email <input type="email" autoComplete="email" required maxLength={160} value={email} onChange={event => setEmail(event.target.value)} disabled={busy} /></label>
        </>)}
        {mode.kind === "verify" && <>
          <p>Open your own brick on the Family Wall. You can keep your title or choose another.</p>
          <label className="family-return-remember"><input type="checkbox" checked={remember} disabled={busy} onChange={event => setRemember(event.target.checked)} /> Remember my brick on this device for 30 days</label>
        </>}
        {mode.kind === "title" && <>
          <div className="family-return-preview" aria-hidden="true"><Badge title={title} name={mode.member.name}/></div>
          <p>Pick a different title for {mode.member.name}. Your brick and original join date stay yours.</p>
          <label>Family title
            <select value={title} onChange={event => setTitle(event.target.value)} disabled={busy}>
              {!TITLES.includes(mode.member.title) && <option value={mode.member.title}>{mode.member.title} (current)</option>}
              {TITLES.map(choice => <option key={choice} value={choice}>{choice}{choice === mode.member.title ? " (current)" : ""}</option>)}
            </select>
          </label>
        </>}
        {error && <p role="alert" className="family-return-error">{error}</p>}
        <div className="family-return-buttons">
          {!(mode.kind === "request" && sent) && <button type="submit" className="gj-cta family-primary-action"
            disabled={busy || (mode.kind === "title" && !TITLES.includes(title))}
          >{busy ? "One moment…" : mode.kind === "request" ? "Email my private link" : mode.kind === "verify" ? "Find my brick on the Wall" : title === mode.member.title ? "Keep this title" : "Save title"}</button>}
          {mode.kind === "verify" && error && <button type="button" className="gj-cta gj-cta--quiet" disabled={busy} onClick={onRequest}>Request a fresh link</button>}
          <button type="button" className="gj-cta gj-cta--quiet" disabled={busy} onClick={onClose}>{mode.kind === "title" ? "Cancel" : "Back to the Wall"}</button>
        </div>
      </form>
    </dialog>
  );
}
