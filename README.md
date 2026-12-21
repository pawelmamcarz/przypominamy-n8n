# n8n-nodes-przypominamy

**n8n community node for [przypominamy.com](https://przypominamy.com/api)** for sending messages through the REST API (SMS, voice/TTS, contacts, groups, blacklist, reports, HMAC-signed webhooks).

- **Install (self-hosted):** n8n *Settings → Community Nodes → Install* → `n8n-nodes-przypominamy@1.2.0`. To send from n8n Cloud or version 1.0.0, use the built-in [HTTP Request node](https://przypominamy.com/integracje/n8n#konfiguracja) with `purpose` in the JSON body. The gateway requires this field for accounts covered by its new-account safeguards.
- **Credentials:** create an API key at [app.przypominamy.com/keys](https://app.przypominamy.com/keys) (`pk_live_…`; `pk_test_…` keys only send to verified numbers). Add it as *Przypominamy.com API*; the test button calls `GET /v1/account`. For the trigger, paste the node's production webhook URL at [app.przypominamy.com/webhook](https://app.przypominamy.com/webhook) and copy the shown `whsec_…` secret into the credential.
- **Action node** *Przypominamy.com SMS*: Message (send SMS, send voice, get, list, cancel), Contact (upsert, list, delete), Group (list, create, add contacts), Blacklist (add, remove, list), Account (get, senders, report, HLR lookup), Template (list). Recipients accept a single number, a comma-separated list (up to 500) or `group:Name`. API errors surface as `NodeApiError` with the error code, offending parameter and `request_id`; *Continue on Fail* is supported.
- **Trigger node** *Przypominamy.com Trigger*: receives `message.sent|delivered|undelivered|failed|expired|received`, `link.clicked` and `email.status` webhooks, verifies `X-Przypominamy-Signature` (`t=<unix>,v1=<hex>`, `v1 = HMAC-SHA256(secret, "<t>.<raw body>")`, 5-minute window) and emits the JSON payload.

Docs: [przypominamy.com/integracje/n8n](https://przypominamy.com/integracje/n8n) · API reference: [przypominamy.com/api/docs](https://przypominamy.com/api/docs). MIT license.

## Example workflows

1. Connect the WooCommerce order trigger to Przypominamy.com SMS. Choose Message, Send SMS. Map the billing phone number to Recipient and add the order number to Text. Set Purpose to “Order confirmation” and use a unique Idempotency Key per order and status. Start with a verified test phone. Test messages reach real devices.
2. Connect Przypominamy.com Trigger to a Switch node. Select Delivered and Undelivered. Route the event by type and store the delivery outcome next to the original message ID. Delivery does not imply the recipient read the message.

## Development

Run `npm ci`, `npm test` and `npm run lint`. Version 1.2 uses English interface labels and preserves existing operation and parameter keys.

The account has a single webhook. On first production activation the trigger checks its URL with GET /v1/account (read scope). Deactivating removes the local binding only. Remove the URL in the dashboard when you stop using the workflow.
