/** A free public quiz RSVP is an email-delivery request, not a Family login.
 * Keep any other event on its existing verification flow. */
export function usesQuizDirectTicket(event: { slug: string; title: string }, businessSlug: string) {
  return process.env.QUIZ_DIRECT_TICKET_EMAIL === "true" && businessSlug === "grandma-jazz"
    && /^quiz-session-\d{4}-\d{2}-\d{2}$/.test(event.slug) && event.title.trim() === "Quiz Session";
}
