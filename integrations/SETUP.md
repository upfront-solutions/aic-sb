# Consultation form setup
This branch is intentionally not production until the integrations have been tested.

## Resend
1. Verify the sending domain in Resend under Domains. Add only the DNS records requested by Resend, preserving existing website and email records.
2. Add the API key as a secret in Vercel: RESEND_API_KEY (sending access only).
3. Add these Vercel variables:
   - RESEND_FROM: e.g. AIC-SB <hello@aic-sb.com> (must belong to the verified domain).
   - INQUIRY_NOTIFY_TO: your actual inbox for lead notifications.
   - RESEND_REPLY_TO: optional inbox where prospective clients can reply. Defaults to INQUIRY_NOTIFY_TO.

## Google Sheets
1. Create a private spreadsheet named AIC-SB Leads. Go to Extensions > Apps Script.
2. Paste Code.gs into the editor. Save, select initializeLeadSheet and run it. Approve access to your spreadsheet. The function creates an Inquiries tab with headers and a shared secret.
3. In Apps Script Project Settings > Script properties, copy SHEETS_WEBHOOK_SECRET directly to a Vercel Secret variable with that exact name. Never paste it in chat or GitHub.
4. Deploy > New deployment > Web app. Execute as Me, access Anyone. Copy the /exec URL into Vercel as SHEETS_WEBHOOK_URL. Keep both values server-side. The endpoint rejects requests without the shared secret.
5. Add variables in Production and, only if you intend to test with a preview deployment, Preview. Redeploy. Use a private test inbox and test lead. Confirm the row, customer email and owner notification.
6. Merge the branch after testing; then remove noindex and configure SEO on the live domain.

The form stores leads before attempting email delivery. The spreadsheet records email send acceptance (not inbox delivery), a New status, follow-up date and notes. Never store sensitive personal information in the lead sheet. Rate limits are basic guardrails; consider a CAPTCHA or WAF rule if abuse occurs. No credentials belong in this public repository.
