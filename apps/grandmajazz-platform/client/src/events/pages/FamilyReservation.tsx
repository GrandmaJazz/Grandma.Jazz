import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { notifyQuizBookingConfirmed } from "@/components/EmbeddedSiteBridge";
import { apiUrl } from "@/lib/api";
import { TITLES } from "@/family-original/lib/mockData";
import { FAMILY_MARKETING_VERSION } from "@shared/family-original/marketingChoice";
import { familyNicknameSchema } from "@shared/family-original/familyValidation";
import { api, fmtDateTime } from "../api";
import { BrickButton, BrickTile, CheckboxRow, EventsLayout, Field, MicroLabel, StateBanner, TextInput } from "../ui";
import type { PublicEventDetail } from "./EventDetail";

type Choice = "member" | "join";
type Booked = {status:"booked"; familyName:string; brick?:{title:string; name:string}; ticketToken:string; duplicate?:boolean};
type Result = Booked | {status:"check-inbox" | "check-quiz-inbox"} | {ok:true};

export function FamilyReservation({ event }: { event: PublicEventDetail }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [memberName, setMemberName] = useState("");
  const [title, setTitle] = useState("");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const emailOnly = event.familyEmailBooking === true;
  const emailLabel = choice === "member" ? "Email you joined with" : emailOnly ? "Your email" : "Email";
  const [ticketLink, setTicketLink] = useState<string | null>(null);
  const bookingApi = apiUrl(`/api/members/access/events/${event.slug}`);
  const [age, setAge] = useState(false);
  const [terms, setTerms] = useState(false);
  const [news, setNews] = useState(false);
  const [emailInvitation,setEmailInvitation]=useState(false);
  useEffect(()=>{let active=true;fetch(apiUrl("/api/members/welcome-mode"),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(v=>{if(active&&v?.invitation===true)setEmailInvitation(true);}).catch(()=>{});return()=>{active=false;};},[]);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Record<string,string>>({});
  const first = useRef<HTMLInputElement>(null);
  const firstTitle = useRef<HTMLSelectElement>(null);
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);
  const joined = useRef<{ key:string; proof?:string } | null>(null);
  const open = event.registration.state === "open" || event.registration.state === "limited";

  useEffect(() => {
    if (choice === "member") first.current?.focus();
    if (choice === "join") firstTitle.current?.focus();
  }, [choice]);

  const claim = useMutation({
    mutationFn: async (): Promise<Booked> => {
      const response = await fetch(`${bookingApi}/claim`, {
        method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({token:ticketLink}),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.status !== "booked") throw new Error(data?.error || "We couldn’t open this ticket. Try again.");
      return data;
    },
    onSuccess: result => { if (!result.duplicate) notifyQuizBookingConfirmed(event.slug, event.status); },
  });

  const reserve = useMutation({
    mutationFn: async (): Promise<Result> => {
      const address = email.trim().toLowerCase();
      if (choice === "member" && emailOnly) {
        const response = await fetch(`${bookingApi}/start`, {
          method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({email:address,ageConfirmed:age,termsAccepted:terms,idempotencyKey,website:honeypot}),
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !["booked","check-inbox","check-quiz-inbox"].includes(data?.status))
          throw new Error(data?.error || "We couldn’t continue with your booking. Try again.");
        return data;
      }
      const name = choice === "join" ? `${title} ${familyNicknameSchema.parse(nickname)}` : memberName.trim();
      const joinKey = `${address}\n${name}`;
      if (choice === "join" && joined.current?.key !== joinKey) {
        const response = await fetch(apiUrl("/api/members"), {
          method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({title, name:familyNicknameSchema.parse(nickname), email:address, eventBookingSlug:emailOnly ? event.slug : undefined,
            ...(!emailInvitation?{marketingConsent:news,marketingConsentVersion:FAMILY_MARKETING_VERSION}:{})}),
        });
        const existingMemberMessage = emailOnly
          ? "Already have a brick? Choose “I’m already Family” and use the email you joined with."
          : "Already have a brick? Choose “I’m already Family” and enter the Family name on it.";
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          if (error.code === "family_name_taken") throw new Error("That Family name is already on the Wall. Try another title or nickname.");
          if (error.code === "family_return_required") throw new Error(existingMemberMessage);
          throw new Error("We couldn’t save your Family name just now. Please try again.");
        }
        if (response.status === 200) throw new Error(existingMemberMessage);
        const saved = await response.json().catch(() => null);
        joined.current = {key:joinKey, proof:saved?.eventBookingProof};
      }
      return api<{ok:true}>(`/events/${event.slug}/family-reserve`,{
        method:"POST",json:{familyName:name,email:address,ageConfirmed:age,termsAccepted:terms,idempotencyKey,website:honeypot,eventBookingProof:joined.current?.proof},
      });
    },
    onSuccess: result => {
      if ("ok" in result || (result.status === "booked" && !result.duplicate)) notifyQuizBookingConfirmed(event.slug, event.status);
    },
  });

  const resetReservation = reserve.reset;
  const resetClaim = claim.reset;
  useEffect(() => {
    if (!emailOnly) return;
    function readTicketLink() {
      const token = new URLSearchParams(window.location.hash.slice(1)).get("event-ticket");
      if (!token) return;
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      resetReservation();
      resetClaim();
      setTicketLink(token);
    }
    readTicketLink();
    window.addEventListener("hashchange", readTicketLink);
    return () => window.removeEventListener("hashchange", readTicketLink);
  }, [emailOnly, resetReservation, resetClaim]);

  function validate() {
    const next:Record<string,string> = {};
    if (choice === "member" && !emailOnly && !memberName.trim()) next.memberName = "Enter the Family name on your brick, including its title.";
    if (choice === "join") {
      if (!TITLES.includes(title)) next.title = "Choose a Family title.";
      const parsed = familyNicknameSchema.safeParse(nickname);
      if (!parsed.success) next.nickname = parsed.error.issues[0]?.message || "Choose a nickname.";
    }
    if (!/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(email.trim()) || email.trim().length > 160) next.email = "Enter a valid email address.";
    if (event.minAge && !age) next.age = `Please confirm you’re ${event.minAge} or older.`;
    if (!terms) next.terms = "Please confirm before reserving.";
    setErrors(next);
    return !honeypot && Object.keys(next).length===0;
  }

  const booking = claim.data || (reserve.data && "status" in reserve.data && reserve.data.status === "booked" ? reserve.data : null);
  const checkInbox = reserve.data && "status" in reserve.data && reserve.data.status === "check-inbox";
  const checkQuizInbox = reserve.data && "status" in reserve.data && reserve.data.status === "check-quiz-inbox";
  return <EventsLayout>
    <MicroLabel>{fmtDateTime(event.startsAt,event.timezone)}</MicroLabel>
    <h1 className="gj-display mt-2 mb-5 text-4xl md:text-5xl">{event.title}</h1>
    {booking ? (
      <BrickTile>
        <div role="status">
          <h2 className="gj-display mb-2 text-3xl">Welcome back, <span className="text-[#B49B73]">{booking.familyName}</span>.</h2>
          <p className="mb-5 text-sm leading-relaxed">You’re on the list. Your ticket is under the name on your Family brick.</p>
          {booking.brick && <img className="mb-5 block w-full max-w-[290px] rounded-lg" width={500} height={163}
            src={apiUrl("/api/brick.png?" + new URLSearchParams({...booking.brick,artwork:"badge-v1"}))} alt="" />}
          <a href={`/events/t/${encodeURIComponent(booking.ticketToken)}/`} target="_top"
            className="inline-block rounded-[10px] border border-[#B49B73] px-4 py-2.5 text-[#EBDCCD] hover:text-white">View my ticket</a>
        </div>
      </BrickTile>
    ) : ticketLink ? (
      <BrickTile>
        <h2 className="gj-display mb-2 text-3xl">Your Family ticket</h2>
        <p className="mb-4 text-sm leading-relaxed">Confirm to reserve one seat under your Family brick. If you’ve already booked through this link, it opens your ticket again.</p>
        {claim.error instanceof Error && <StateBanner kind="error">{claim.error.message}</StateBanner>}
        <div className="flex flex-wrap gap-3">
          <BrickButton disabled={claim.isPending} onClick={()=>claim.mutate()}>{claim.isPending ? "Opening…" : "Open my ticket"}</BrickButton>
          <BrickButton variant="quiet" disabled={claim.isPending} onClick={()=>{claim.reset();setChoice("member");setTicketLink(null);}}>Use my signup email</BrickButton>
        </div>
      </BrickTile>
    ) : checkQuizInbox ? (
      <BrickTile>
        <h2 className="gj-display mb-2 text-3xl">Your request is in.</h2>
        <p role="status" className="mb-4 text-sm leading-relaxed">If your signup email matches and there’s a seat free, we’ll reserve it and email your finished ticket. No confirmation click needed.</p>
        <p className="mb-4 text-sm">No email? Check spam or ask Grandma Jazz to check your booking.</p>
        <BrickButton variant="quiet" onClick={()=>{reserve.reset();setErrors({});}}>Use a different email</BrickButton>
      </BrickTile>
    ) : checkInbox ? (
      <BrickTile>
        <h2 className="gj-display mb-2 text-3xl">Check your inbox</h2>
        <p role="status" className="mb-4 text-sm leading-relaxed">If that email belongs to an active Family brick, we’ll send one ticket link. Open it within 20 minutes to confirm your seat. No code or name to remember.</p>
        <p className="mb-4 text-sm">Nothing arrived? Check spam, try the email you joined with, or ask Grandma Jazz for help.</p>
        <BrickButton variant="quiet" onClick={()=>{reserve.reset();setErrors({});}}>Use a different email</BrickButton>
      </BrickTile>
    ) : reserve.isSuccess ? (
      <BrickTile>
        <div role="status">
          <h2 className="gj-display mb-2 text-3xl">You’re on the list.</h2>
          <p className="text-sm leading-relaxed">Your ticket reserves one seat. We’ll email your ticket and Family brick. No need to check your inbox to finish booking.</p>
        </div>
      </BrickTile>
    ) : !open ? (
      <StateBanner kind="info">Reservations aren’t available for this event right now.{" "}
        <Link href={`/events/${event.slug}`} className="underline">Back to the event</Link>
      </StateBanner>
    ) : (
      <BrickTile>
        <h2 className="gj-display mb-2 text-2xl text-white sm:text-3xl">Oh hey, are you <span className="text-[#B49B73]">part of the Family</span> yet?</h2>
        <p className="mb-4 text-sm leading-relaxed text-[#e3dcd4]/90">
          {emailOnly
            ? "Coming together? Each person books separately with their own email and Family brick. Joining is free."
            : "Each person needs their own ticket under a different Family name. Joining is free, with exclusive first peeks and discounts in our online shop."}
        </p>
        <div className="mb-5 grid gap-2 sm:grid-cols-2" role="group" aria-label="Are you already a Family member?">
          <BrickButton type="button" variant={choice==="member" ? "solid" : "quiet"} disabled={reserve.isPending} aria-pressed={choice==="member"}
            onClick={()=>{setErrors({});reserve.reset();setChoice("member");}}>I’m already Family</BrickButton>
          <BrickButton type="button" variant={choice==="join" ? "solid" : "quiet"} disabled={reserve.isPending} aria-pressed={choice==="join"}
            onClick={()=>{setErrors({});reserve.reset();setChoice("join");}}>Join the Family</BrickButton>
        </div>
        {choice && <form key={emailOnly ? choice : undefined} noValidate onSubmit={(e)=>{e.preventDefault();if(!reserve.isPending&&validate()) reserve.mutate();}}>
          {reserve.error instanceof Error && <StateBanner kind="error">{reserve.error.message}</StateBanner>}
          <fieldset disabled={reserve.isPending} className="min-w-0">
            {choice==="member" ? (!emailOnly && (
              <Field label="Your Family name" hint="Use the name on your brick, including your title." error={errors.memberName} required>
                {(id,desc)=><TextInput id={id} ref={first} aria-describedby={desc} aria-invalid={!!errors.memberName} placeholder="e.g. Sister Sena" value={memberName} maxLength={100} onChange={e=>setMemberName(e.target.value)} />}
              </Field>
            )) : (
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="Family title" error={errors.title} required>
                  {(id,desc)=><select id={id} ref={firstTitle} aria-describedby={desc} aria-invalid={!!errors.title}
                    className="w-full rounded-[10px] border-2 border-white/50 bg-black px-4 py-2.5 text-white"
                    value={title} onChange={e=>setTitle(e.target.value)}><option value="">Choose a title</option>{TITLES.map(t=><option key={t}>{t}</option>)}</select>}
                </Field>
                <Field label="Family nickname" hint="The name that goes on your brick." error={errors.nickname} required>
                  {(id,desc)=><TextInput id={id} aria-describedby={desc} aria-invalid={!!errors.nickname} value={nickname} maxLength={12} onChange={e=>setNickname(e.target.value)} />}
                </Field>
              </div>
            )}
            <Field label={emailLabel} error={errors.email}
              hint={<>{emailOnly
                ? choice === "member"
                  ? event.quizDirectTicket
                    ? "We’ll send the finished ticket to this email. No need to confirm from your inbox."
                    : "On a new device, you may need to open a private link from your inbox to confirm your seat."
                  : "Use your own email for your membership and ticket. Only your Family name goes on your brick."
                : "Your Family name goes on your brick, not your email. We use your email for your membership and tickets."}{" "}
                <a href="/privacy/" target="_blank" rel="noopener noreferrer" className="text-white/75 underline underline-offset-2">Privacy details</a></>} required>
              {(id,desc)=><TextInput id={id} ref={choice === "member" && emailOnly ? first : undefined} type="email" autoComplete="email" required={emailOnly || undefined} aria-describedby={desc} aria-invalid={!!errors.email}
                maxLength={160} value={email} onChange={e=>setEmail(e.target.value)} />}
            </Field>
            <div className="absolute -left-[9999px] top-auto" aria-hidden="true">
              <label htmlFor="family-reservation-website">Website</label>
              <input id="family-reservation-website" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={e=>setHoneypot(e.target.value)} />
            </div>
            {event.minAge && <CheckboxRow checked={age} onChange={setAge} required>
              I’m {event.minAge} or older.
              {errors.age && <span role="alert" className="block text-red-300">{errors.age}</span>}
            </CheckboxRow>}
            <CheckboxRow checked={terms} onChange={setTerms} required>
              Grandma Jazz can use these details to manage my booking.
              {errors.terms && <span role="alert" className="block text-red-300">{errors.terms}</span>}
            </CheckboxRow>
            {choice==="join" && !emailInvitation && <CheckboxRow checked={news} onChange={setNews}>Send me Family news and offers (optional).</CheckboxRow>}
            <BrickButton type="submit" disabled={reserve.isPending} className="mt-4 w-full sm:w-auto">
              {reserve.isPending ? "Continuing…" : choice==="join" ? "Join & reserve my seat" : emailOnly ? "Continue to my ticket" : "Reserve my seat"}
            </BrickButton>
          </fieldset>
        </form>}
      </BrickTile>
    )}
    <p className="mt-6"><Link href={`/events/${event.slug}`} className="text-sm text-[#B49B73] underline">Back to the event</Link></p>
  </EventsLayout>;
}
