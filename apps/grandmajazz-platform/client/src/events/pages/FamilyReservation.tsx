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

export function FamilyReservation({ event }: { event: PublicEventDetail }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [memberName, setMemberName] = useState("");
  const [title, setTitle] = useState("");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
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
  const joined = useRef<string | null>(null);
  const open = event.registration.state === "open" || event.registration.state === "limited";

  useEffect(() => {
    if (choice === "member") first.current?.focus();
    if (choice === "join") firstTitle.current?.focus();
  }, [choice]);

  const reserve = useMutation({
    mutationFn: async () => {
      const address = email.trim().toLowerCase();
      const name = choice === "join" ? `${title} ${familyNicknameSchema.parse(nickname)}` : memberName.trim();
      if (choice === "join" && joined.current !== `${address}\n${name}`) {
        const response = await fetch(apiUrl("/api/members"), {
          method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({title, name:familyNicknameSchema.parse(nickname), email:address,
            ...(!emailInvitation?{marketingConsent:news,marketingConsentVersion:FAMILY_MARKETING_VERSION}:{})}),
        });
        const existingMemberMessage = "Already have a brick? Choose “I’m already Family” and enter the Family name on it.";
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          if (error.code === "family_name_taken") throw new Error("That Family name is already on the Wall. Try another title or nickname.");
          if (error.code === "family_return_required") throw new Error(existingMemberMessage);
          throw new Error("We couldn’t save your Family name just now. Please try again.");
        }
        if (response.status === 200) throw new Error(existingMemberMessage);
        joined.current = `${address}\n${name}`;
      }
      return api<{ok:true}>(`/events/${event.slug}/family-reserve`,{
        method:"POST",json:{familyName:name,email:address,ageConfirmed:age,termsAccepted:terms,idempotencyKey,website:honeypot},
      });
    },
    onSuccess: result => {
      if (result.ok === true) notifyQuizBookingConfirmed(event.slug, event.status);
    },
  });

  function validate() {
    const next:Record<string,string> = {};
    if (choice === "member" && !memberName.trim()) next.memberName = "Enter the Family name on your brick, including its title.";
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

  return <EventsLayout>
    <MicroLabel>{fmtDateTime(event.startsAt,event.timezone)}</MicroLabel>
    <h1 className="gj-display mt-2 mb-5 text-4xl md:text-5xl">{event.title}</h1>
    {reserve.isSuccess ? (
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
        <p className="mb-4 text-sm leading-relaxed text-[#e3dcd4]/90">Each person needs their own ticket under a different Family name. Joining is free, with exclusive first peeks and discounts in our online shop.</p>
        <div className="mb-5 grid gap-2 sm:grid-cols-2" role="group" aria-label="Are you already a Family member?">
          <BrickButton type="button" variant={choice==="member" ? "solid" : "quiet"} disabled={reserve.isPending} aria-pressed={choice==="member"}
            onClick={()=>{setErrors({});reserve.reset();setChoice("member");}}>I’m already Family</BrickButton>
          <BrickButton type="button" variant={choice==="join" ? "solid" : "quiet"} disabled={reserve.isPending} aria-pressed={choice==="join"}
            onClick={()=>{setErrors({});reserve.reset();setChoice("join");}}>Join the Family</BrickButton>
        </div>
        {choice && <form noValidate onSubmit={(e)=>{e.preventDefault();if(!reserve.isPending&&validate()) reserve.mutate();}}>
          {reserve.error instanceof Error && <StateBanner kind="error">{reserve.error.message}</StateBanner>}
          <fieldset disabled={reserve.isPending} className="min-w-0">
            {choice==="member" ? (
              <Field label="Your Family name" hint="Use the name on your brick, including your title." error={errors.memberName} required>
                {(id,desc)=><TextInput id={id} ref={first} aria-describedby={desc} aria-invalid={!!errors.memberName} placeholder="e.g. Sister Sena" value={memberName} maxLength={100} onChange={e=>setMemberName(e.target.value)} />}
              </Field>
            ) : (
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
            <Field label={choice==="member"?"Email you joined with":"Email"} error={errors.email}
              hint={<>Your Family name goes on your brick, not your email. We use your email for your membership and tickets.{" "}
                <a href="/privacy/" target="_blank" rel="noopener noreferrer" className="text-white/75 underline underline-offset-2">Privacy details</a></>} required>
              {(id,desc)=><TextInput id={id} type="email" autoComplete="email" aria-describedby={desc} aria-invalid={!!errors.email}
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
              {reserve.isPending ? "Reserving…" : choice==="join" ? "Join & reserve my seat" : "Reserve my seat"}
            </BrickButton>
          </fieldset>
        </form>}
      </BrickTile>
    )}
    <p className="mt-6"><Link href={`/events/${event.slug}`} className="text-sm text-[#B49B73] underline">Back to the event</Link></p>
  </EventsLayout>;
}
