import { useMemo, useState } from "react";
import { notifyQuizBookingConfirmed } from "@/components/EmbeddedSiteBridge";
import { apiUrl } from "@/lib/api";
import { TITLES } from "@/family-original/lib/mockData";
import { FAMILY_MARKETING_VERSION } from "@shared/family-original/marketingChoice";
import { familyNicknameSchema } from "@shared/family-original/familyValidation";
import { Link, useLocation, useRoute } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { api, ApiError, fmtDateTime } from "../api";
import { useEventDetail } from "./EventDetail";
import { FamilyReservation } from "./FamilyReservation";
import {
  BrickButton, BrickTile, CheckboxRow, EmptyState, EventsLayout, Field,
  MicroLabel, Spinner, StateBanner, TextArea, TextInput,
} from "../ui";

interface RegisterResponse {
  ticketToken: string;
  ticketReference: string;
  duplicate: boolean;
}

export default function Register() {
  const [, params] = useRoute("/events/:slug/register");
  const [, navigate] = useLocation();
  const { data, isLoading, error } = useEventDetail(params?.slug);

  // one idempotency key per form mount: refresh-resubmits reuse the same registration
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [resent, setResent] = useState(false);
  const [familyTitle, setFamilyTitle] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [familyMarketing, setFamilyMarketing] = useState(false);
  const [familyError, setFamilyError] = useState("");
  const [familyCode, setFamilyCode] = useState("");
  const [codeSentTo, setCodeSentTo] = useState("");
  const codeMutation = useMutation({
    mutationFn: (recipient: string) => api(`/events/${params?.slug}/family-code`, {
      method:"POST", json:{email:recipient, idempotencyKey},
    }),
    onSuccess: (_response, recipient) => setCodeSentTo(recipient),
  });

  const mutation = useMutation({
    mutationFn: () =>
      api<RegisterResponse>(`/events/${params?.slug}/register`, {
        method: "POST",
        json: {
          fullName, email, phone, notes,
          ageConfirmed, termsAccepted, marketingConsent,
          idempotencyKey, familyCode,
          website: "", // honeypot — humans never fill this
        },
      }),
    onSuccess: (result) => {
      if (result.duplicate === false && data && !data.preview) {
        notifyQuizBookingConfirmed(data.event.slug, data.event.status);
      }
      navigate(`/events/t/${result.ticketToken}`);
    },
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      if (!TITLES.includes(familyTitle)) throw new Error("Choose your Family title.");
      const nickname = familyNicknameSchema.safeParse(familyName);
      if (!nickname.success) throw new Error(nickname.error.issues[0]?.message || "Choose your Family name.");
      const response = await fetch(apiUrl("/api/members"), {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: familyTitle, name: nickname.data, email: email.trim(), marketingConsent: familyMarketing, marketingConsentVersion: FAMILY_MARKETING_VERSION }),
      });
      if (!response.ok) throw new Error("We could not add your Family name. Please try again.");
      if (response.status !== 201) throw new Error("There’s already a Family record for this email. Please contact Grandma Jazz so we can help you reserve.");
    },
    onSuccess: () => { setFamilyError(""); mutation.mutate(); },
    onError: error => setFamilyError(error instanceof Error ? error.message : "Could not join."),
  });

  const resendMutation = useMutation({
    mutationFn: () => api(`/events/${params?.slug}/resend-ticket`, { method: "POST", json: { email } }),
    onSuccess: () => setResent(true),
  });

  if (isLoading) return <EventsLayout><Spinner label="Loading" /></EventsLayout>;
  if (error || !data) {
    return (
      <EventsLayout>
        <EmptyState title="We couldn't find that event">
          <a href="/events/" className="underline hover:text-[#B49B73]">See all events</a>
        </EmptyState>
      </EventsLayout>
    );
  }
  const event = data.event;
  if (event.familyRequired && event.familyIdentityBooking) return <FamilyReservation key={event.slug} event={event} />;
  const open = event.registration.state === "open" || event.registration.state === "limited";

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = "Please tell us your name";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) errs.email = "Please enter a valid email address";
    if (phone.trim().replace(/[\s().-]/g, "").length < 6) errs.phone = "Please enter a valid phone number";
    if (event.familyRequired && (codeSentTo !== email.trim().toLowerCase() || !/^[A-F0-9]{12}$/i.test(familyCode.replace(/[ -]/g,"")))) errs.code = "Enter the code you received by email";
    if (event.minAge && !ageConfirmed) errs.age = `Please confirm you are ${event.minAge} or older`;
    if (!termsAccepted) errs.terms = "Please accept the event terms";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submitError = mutation.error instanceof ApiError ? mutation.error : null;
  const duplicateEmail = submitError?.code === "duplicate_email";
  const familyRequired = submitError?.code === "family_required";
  const nameField = (
    <Field label="Full name" required error={fieldErrors.fullName}>
      {(id, describedBy) => (
        <TextInput id={id} aria-describedby={describedBy} aria-invalid={!!fieldErrors.fullName}
          autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      )}
    </Field>
  );

  return (
    <EventsLayout>
      <MicroLabel>{fmtDateTime(event.startsAt, event.timezone)}</MicroLabel>
      <h1 className="gj-display mt-2 mb-2 text-4xl md:text-5xl">{event.title}</h1>
      {event.familyRequired ? (
        <section aria-labelledby="family-booking-welcome" className="my-6 max-w-2xl rounded-[20px] border border-[#B49B73]/40 bg-black px-5 py-5 text-sm leading-relaxed text-[#e3dcd4]/85 sm:px-6">
          <h2 id="family-booking-welcome" className="gj-display mb-2 text-2xl text-white">Oh hey, are you part of the Family yet?</h2>
          <p>All our events are for Family members. When you reserve, your seat goes under your own Family name.</p>
          {open && (
            <>
              <p className="mt-3">Joining is free. You get your own brick on the Family Wall, can book Family gatherings like quiz night, and get access to Family discounts in our online shop.</p>
              <p className="mt-3">Already in? Use the email you joined with. New here? Start with your email below. You can choose your Family name right here before you reserve.</p>
            </>
          )}
        </section>
      ) : <p className="mb-8 text-sm font-light text-[#e3dcd4]/70">Reserve your place.</p>}

      {!open ? (
        <StateBanner kind="info">
          Registration is not available right now (
          {{
            not_yet_open: "it hasn't opened yet",
            full: "the event is fully booked",
            closed: "it has closed",
            cancelled: "the event was cancelled",
            completed: "the event has ended",
          }[event.registration.state] ?? "unavailable"}
          ). <Link href={`/events/${event.slug}`} className="underline">Back to the event</Link>
        </StateBanner>
      ) : (
        <BrickTile>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (validate() && !mutation.isPending) mutation.mutate();
            }}
          >
            {submitError && !duplicateEmail && !familyRequired && (
              <StateBanner kind="error">{submitError.message}</StateBanner>
            )}
            {familyRequired && (
              <StateBanner kind="info">
                <p className="mb-3">Let’s make you a Family name. Choose a title and a nickname for your brick, then reserve your seat.</p>
                <Field label="Family title" required>{(id) => <select id={id} className="w-full rounded border border-[#B49B73]/60 bg-black p-3 text-white" value={familyTitle} onChange={e=>setFamilyTitle(e.target.value)}><option value="">Choose title</option>{TITLES.map(title=><option key={title}>{title}</option>)}</select>}</Field>
                <Field label="Family name" required>{(id) => <TextInput id={id} value={familyName} onChange={e=>setFamilyName(e.target.value)} maxLength={12}/>}</Field>
                <CheckboxRow checked={familyMarketing} onChange={setFamilyMarketing}>Keep me in the loop with Grandma Jazz emails (optional)</CheckboxRow>
                {familyError && <p role="alert">{familyError}</p>}
                <BrickButton type="button" onClick={()=>joinMutation.mutate()} disabled={joinMutation.isPending || mutation.isPending}>{joinMutation.isPending ? "Joining…" : "Join the Family & reserve"}</BrickButton>
              </StateBanner>
            )}
            {duplicateEmail && (
              <StateBanner kind="warn">
                <p>{submitError!.message}</p>
                {event.emailAvailable ? <div className="mt-3">
                  {resent ? (
                    <span role="status">Done — check your inbox (and spam folder).</span>
                  ) : (
                    <BrickButton type="button" onClick={() => resendMutation.mutate()} disabled={resendMutation.isPending}>
                      {resendMutation.isPending ? "Sending…" : "Resend my ticket"}
                    </BrickButton>
                  )}
                </div> : <p className="mt-3">Please contact Grandma Jazz if you need your ticket link again.</p>}
              </StateBanner>
            )}

            {!event.familyRequired && nameField}
            <Field label="Email" required hint={event.familyRequired ? (
              <>
                <span className="text-white/75">Your chosen Family name goes on your brick. Your email stays private.</span>{" "}
                We use it for your Family membership and bookings. Family news is optional.{" "}
                <a href="/privacy/" target="_blank" rel="noopener noreferrer" className="text-white/75 underline underline-offset-2">Privacy details</a>
              </>
            ) : event.emailAvailable ? "Your ticket is sent here" : "Your ticket opens in your browser after booking"} error={fieldErrors.email}>
              {(id, describedBy) => (
                <TextInput id={id} type="email" inputMode="email" aria-describedby={describedBy} aria-invalid={!!fieldErrors.email}
                  autoComplete="email" value={email} disabled={mutation.isPending || joinMutation.isPending}
                  onChange={(e) => {
                    setEmail(e.target.value); setFamilyCode(""); setCodeSentTo(""); codeMutation.reset(); mutation.reset(); setFamilyError("");
                  }} />
              )}
            </Field>
            {event.familyRequired && <div className="mb-5">
              <BrickButton type="button" disabled={codeMutation.isPending || mutation.isPending || joinMutation.isPending} onClick={() => {
                const recipient = email.trim().toLowerCase();
                if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(recipient)) {
                  setFieldErrors({...fieldErrors,email:"Please enter a valid email address"}); return;
                }
                setFieldErrors({...fieldErrors,email:""}); codeMutation.mutate(recipient);
              }}>{codeMutation.isPending ? "Sending…" : codeSentTo ? "Send another code" : "Email me a code"}</BrickButton>
              {codeMutation.error instanceof Error && <p role="alert" className="mt-2 text-red-300">{codeMutation.error.message}</p>}
              {codeSentTo === email.trim().toLowerCase() && codeSentTo !== "" &&
                <Field label="Email verification code" required error={fieldErrors.code} hint="Check your inbox and spam folder. Keep this form open.">
                  {(id, describedBy) => <TextInput id={id} aria-describedby={describedBy} autoComplete="one-time-code" autoCapitalize="characters"
                    maxLength={16} value={familyCode} onChange={e=>setFamilyCode(e.target.value)}/>}
                </Field>}
            </div>}
            {event.familyRequired && nameField}
            <Field label="Phone" required error={fieldErrors.phone}>
              {(id, describedBy) => (
                <TextInput id={id} type="tel" inputMode="tel" aria-describedby={describedBy} aria-invalid={!!fieldErrors.phone}
                  autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              )}
            </Field>
            <Field label="Notes (optional)" hint="Anything we should know — allergies, wheelchair access, a special occasion">
              {(id) => (
                <TextArea id={id} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
              )}
            </Field>

            {/* honeypot: visually hidden, tabbable-skipped */}
            <div className="absolute -left-[9999px] top-auto" aria-hidden="true">
              <label htmlFor="reg-website">Website</label>
              <input id="reg-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>

            {event.minAge && (
              <CheckboxRow checked={ageConfirmed} onChange={setAgeConfirmed} required>
                I confirm I am {event.minAge} or older
                {fieldErrors.age && <span role="alert" className="block text-red-300">{fieldErrors.age}</span>}
              </CheckboxRow>
            )}
            <CheckboxRow checked={termsAccepted} onChange={setTermsAccepted} required>
              I agree that Grandma Jazz uses these details to manage my registration and entry for this event.
              {fieldErrors.terms && <span role="alert" className="block text-red-300">{fieldErrors.terms}</span>}
            </CheckboxRow>
            <CheckboxRow checked={marketingConsent} onChange={setMarketingConsent}>
              Keep me posted about future Grandma Jazz nights (optional)
            </CheckboxRow>

            <div className="mt-6">
              <BrickButton type="submit" disabled={mutation.isPending || joinMutation.isPending} className="w-full sm:w-auto" aria-live="polite">
                {mutation.isPending ? "Reserving…" : "Reserve my place"}
              </BrickButton>
            </div>
          </form>
        </BrickTile>
      )}

      <p className="mt-8">
        <Link href={`/events/${event.slug}`} className="text-xs font-sans uppercase tracking-[0.2em] text-[#B49B73] underline hover:text-[#F5F1E6]">
          ← Back to the event
        </Link>
      </p>
    </EventsLayout>
  );
}
