# Family welcome email release

Purpose: restore essential membership confirmation using the existing verified .com SMTP transport. New member receives the brick independently of marketing consent. The invitation is optional and confirmed by an explicit POST, never a link click or GET. No historical welcome replay, no new email service or increase to Mailchimp plan.

## Release gates

1. Validate website and platform tests with an isolated database; apply the additive family/0002_email_invitations.sql migration before enabling. Preserve all existing permissions and members.
2. Deploy the backend and front-end together with FAMILY_WELCOME_EMAIL_MODE disabled. Existing signup remains unchanged and Mailchimp welcome remains in service.
3. Verify SMTP authentication, then use a controlled test fixture and inbox on staging; test no opt-in, positive confirmation, repeated confirmation, expired token, full audience, unchanged existing consent, and no duplicate welcome. Review outbox acceptance and recipient inbox.
4. Confirm the nine admitted recovery members' welcome email actually sent and check the active Day 2 review flow. Pause only Mailchimp welcome journey 3329 (do not pause 3310). Confirm no pending welcome enrolments. Set MAILCHIMP_WELCOME_ENABLED=false and FAMILY_WELCOME_EMAIL_MODE=smtp in the existing platform runtime once the migration and staged test pass. Do not replay the old outbox.
5. Confirm /api/members/welcome-mode returns invitation:true, new-member signup no longer displays marketing options, email arrives from the existing SMTP mailbox, and confirmation admits only after explicit choice. Review capacity (495) and retain opt-out controls.

Rollback: disable FAMILY_WELCOME_EMAIL_MODE first, confirm no pending direct welcome rows, and restore the previous Mailchimp welcome mode only when safe. Do not delete invitation records or replay customer mail. SMTP acceptance is not proof of inbox delivery.

The invitation token is hashed in the invitation table, and the raw link is kept in the private outbox message. Do not expose logs or database contents. A request made by clicking the email's link loads a confirmation screen but does not change consent.
