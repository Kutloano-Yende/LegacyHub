# LegacyHub User Guide

This guide covers **LegacyHub v1.0.0 — Hackathon Edition**. It explains both account-backed use and the prepared John Mokoena demonstration.

> **Important:** LegacyHub provides prototype guidance. Confirm requirements, forms, eligibility, and timelines with the relevant South African institution or a qualified professional.

## Getting started

### Explore without an account

1. Open **Sign in**.
2. Select **Experience the demo**.
3. Wait while LegacyHub prepares the John Mokoena Recovery Journey.
4. The application opens Dashboard with a complete sample case.

Demo changes do not write to Supabase. Starting the demo again resets its known browser-stored overrides.

### Create an account-backed case

1. Select **Create an account**.
2. Enter a name, valid email address, and password of at least eight characters.
3. If email confirmation is enabled in the connected Supabase project, open the confirmation link.
4. Complete **Start a recovery journey**.
5. Enter the deceased’s details, including a valid 13-digit South African ID number.
6. Submit the form. LegacyHub creates the case and its nine default stages, then opens Dashboard.

The journey draft survives a sign-in redirect in the same browser session. Existing account sessions are restored on refresh.

## Dashboard

Dashboard is the family’s case summary.

### What it shows

- Overall recovery percentage and completed-stage count.
- Current stage, responsible institution, typical duration, and direct link to that stage.
- A chart showing complete, in-progress, and upcoming stages.
- Document readiness and potential-benefit counts.
- Family tasks, including due and overdue states.
- In-app reminders that can be dismissed.
- A stage-aware recommendation and link to the Family Guide.
- Family-circle members and recent demonstration activity.

### Task actions

- **Add:** enter a task, optionally choose a due date, then select the add button.
- **Complete or reopen:** select the checkbox beside the task.
- **Delete:** select the delete icon beside the task.

For authenticated cases, task changes persist in Supabase. Demo task changes are intentionally temporary and never alter live data.

## Recovery Journey

Recovery Journey displays nine stages in chronological order:

1. Death registered
2. Death certificate issued
3. Funeral arrangements
4. Estate reported to the Master
5. Retirement and group benefits
6. Insurance and policy claims
7. Estate administration
8. Property transfer
9. Completion

### Using the timeline

- The filled green nodes are complete.
- The highlighted amber node is the current stage.
- Numbered pale nodes are upcoming.
- Select a stage to see its owner, duration, required documents, next step, and a contextual Guide tip.
- Select **Mark stage complete** to advance the journey or **Reopen this stage** to move the active point back.

Progress is calculated as completed stages divided by all stages. Stage changes persist for authenticated cases and use browser storage for Demo Mode.

## Documents

Documents combines a requirement checklist with a secure vault.

### Upload a document

1. Select **Upload document**, or select **Add** beside a missing requirement.
2. Choose a PDF, JPEG, or PNG file smaller than 10 MB.
3. Choose or confirm the document category.
4. Submit the upload.

Categories are Identity, Estate, Benefits, Insurance, and Property.

### Preview and remove

- Select **Preview** on an uploaded item. Authenticated files use a short-lived signed URL from the private Storage bucket.
- Select **Remove** to delete an uploaded item. A removed required item returns to its missing state after refresh.
- Demo sample records show a safe confirmation preview rather than real personal content.

The readiness percentage is uploaded items divided by the total required and uploaded document records.

## Benefits

Benefits groups potential checks into:

- Retirement
- Employer
- Insurance
- Government
- Credit

Use the category filters to narrow the list. Each card explains why the benefit may be relevant, which documents would normally be required, and the recommended next action.

All benefit cards in v1.0.0 are explicitly labelled demonstration matches. LegacyHub has not queried Eskom, a retirement fund, bank, insurer, or government database.

## Resources

Resources is an in-app directory for common South African institutions and processes.

### Search and filter

- Search by institution name or description.
- Filter by Government, Financial, or Legal.
- Select a resource card to open its details without leaving LegacyHub.

Each detail view contains a summary, typical required documents, estimated timing, and a practical next step. Information must be verified with the institution because forms and requirements can change.

## Family Guide

The Family Guide provides compassionate, stage-aware prototype assistance.

### Ask a question

- Select a suggested question or type a plain-language question.
- Press Enter or select the send button.
- A calm loading indicator appears while the response is prepared.
- Use **New conversation** to clear the current history.

The strongest scripted topics in this release cover legal-professional requirements, missing documents, institutional timing, and Section 37C retirement-fund decisions.

### Generate a recovery plan

Select **Generate plan** in the side panel. LegacyHub presents:

- The next recommended action.
- Four stages beginning at the current point.
- The first required documents to collect.
- A prompt to discuss the plan further.

Authenticated conversation history is stored in Supabase and cached in the browser. Demo and degraded-mode history stays in browser storage. If the browser is offline, the Guide explains the fallback and directs the user to the built-in journey information.

> In v1.0.0, responses come from transparent fixed scripts, not a live language model. They are not legal, financial, or institutional confirmation.

## Family Members

Family Members is located under **Profile → Family members**.

### Available actions

- Add a family member’s name, email, and role.
- Edit an existing member.
- Change a member’s role.
- Remove a member from the case.

Available roles are Executor, Beneficiary, Attorney, and Family member. Duplicate emails in the same case are rejected by the data layer.

Authenticated family records persist in Supabase. Demo family changes are saved only in the current browser. In this release, adding a family member records the intended collaboration circle; it does not send an email invitation or grant a separate user access.

## Profile

Profile contains four sections.

### Family members

Manage the people and roles described above.

### Preferences

Shows the planned reminder, language, appearance, and privacy settings. These preference rows are read-only in the Hackathon Edition.

### Saved cases

Shows the current case reference and progress. Authenticated users can open **Edit case details** to update the journey form.

### Account

- Update the account display name.
- View the account email.
- Export the current case, stages, and family members as JSON.
- Delete an authenticated journey after reviewing the permanent-action warning.

Deleting a journey cascades to its related stages, tasks, family records, documents, and guide messages in the database. Export first if a local record is required.

## Authentication and privacy

- Email/password accounts are managed by Supabase Auth.
- Protected Profile routes wait for session restoration before redirecting.
- Sign-out returns to the landing page.
- Live records are protected by owner-scoped Row-Level Security.
- Private file access is restricted to the authenticated owner folder.
- Google sign-in, Microsoft sign-in, and password reset are visual future-integration states in this release; the application displays a clear message rather than starting an incomplete flow.

## Offline and error behavior

- A network banner appears when the browser is offline.
- The John Mokoena demo remains navigable without Supabase.
- The Family Guide switches to a deterministic offline response.
- Data failures appear close to the affected screen and use readable messages.
- Loading skeletons prevent empty flashes while sessions and records are resolving.
- Failed guide-message persistence keeps the local conversation and explains that it remains in the browser.

If a live authenticated mutation fails, confirm the network connection and connected Supabase project, then retry. Do not enter service-role credentials in the browser application.

## John Mokoena demo reference

| Detail | Value |
| --- | --- |
| Name | John Mokoena |
| Age | 58 |
| Province | Gauteng |
| Employer | Eskom |
| Marital status | Married |
| Date of death | 2 August 2026 |
| Case reference | LH-2026-0802-JM |
| Prepared progress | 3 of 9 stages complete, 33% |
| Prepared documents | 3 of 7 available, 43% |
| Prepared family members | 3 |
| Prepared potential benefits | 5 demonstration checks |
