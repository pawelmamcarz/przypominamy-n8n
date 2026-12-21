import { createHmac, timingSafeEqual } from 'node:crypto';

import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';
import { NodeConnectionType, NodeOperationError } from 'n8n-workflow';

const MAX_AGE_SECONDS = 300;


export class PrzypominamyTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Przypominamy.com Trigger',
		name: 'przypominamyTrigger',
		icon: { light: 'file:przypominamy.svg', dark: 'file:przypominamy.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{ $parameter["events"].join(", ") }}',
		description:
			'Start a workflow when a message status changes, a reply arrives or a link is clicked',
		defaults: { name: 'Przypominamy.com Trigger' },
		inputs: [],
		outputs: [NodeConnectionType.Main],
		credentials: [{ name: 'przypominamyApi', required: true }],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'przypominamy',
			},
		],
		properties: [
			{
				displayName:
					'Copy the Production URL into the <a href="https://app.przypominamy.com/webhook" target="_blank">Webhook settings</a> and save the signing secret in your n8n credentials. The trigger rejects invalid signatures.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				options: [
					{ name: 'Delivered (message.delivered)', value: 'message.delivered' },
					{ name: 'Email Status Changed', value: 'email.status', description: 'Email identifier, new status and reference' },
					{ name: 'Expired (message.expired)', value: 'message.expired' },
					{ name: 'Failed (message.failed)', value: 'message.failed' },
					{ name: 'Link Clicked (link.clicked)', value: 'link.clicked', description: 'First click on a tracked link' },
					{ name: 'Reply (message.received)', value: 'message.received', description: 'Inbound SMS with data.inbound and data.opt_out' },
					{ name: 'Sent (message.sent)', value: 'message.sent', description: 'The provider accepted the message for delivery' },
					{ name: 'Undelivered (message.undelivered)', value: 'message.undelivered' },
				],
				default: ['message.delivered', 'message.undelivered', 'message.failed', 'message.expired'],
				description: 'Select the events that start the workflow. Other events are acknowledged and ignored.',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Verify Signature',
						name: 'verifySignature',
						type: 'boolean',
						default: true,
						description:
							'Whether to verify X-Przypominamy-Signature using HMAC-SHA256 and a five-minute window. Disable only for tests.',
					},
					{
						displayName: 'Data Only',
						name: 'dataOnly',
						type: 'boolean',
						default: false,
						description: 'Whether to output the data object without the event envelope',
					},
				],
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const url = this.getNodeWebhookUrl('default');
				return !!url && this.getWorkflowStaticData('node').registeredUrl === url;
			},
			async create(this: IHookFunctions): Promise<boolean> {
				const url = this.getNodeWebhookUrl('default');
				const credentials = await this.getCredentials('przypominamyApi');
				const options = this.getNodeParameter('options', {}) as { verifySignature?: boolean };
				if (options.verifySignature !== false && !credentials.webhookSecret) {
					throw new NodeOperationError(this.getNode(), 'Save the webhook signing secret in your credentials first.');
				}
				if (this.getMode() === 'manual') return true;
				const account = await this.helpers.httpRequestWithAuthentication.call(this, 'przypominamyApi', {
					method: 'GET',
					url: String(credentials.baseUrl || 'https://api.przypominamy.com').replace(/\/$/, '') + '/v1/account',
					json: true,
				});
				if (!url || account.webhook_url !== url) {
					throw new NodeOperationError(this.getNode(), 'Check the Production URL in your Przypominamy.com webhook settings. The account has one shared webhook.');
				}
				this.getWorkflowStaticData('node').registeredUrl = url;
				return true;
			},
			async delete(this: IHookFunctions): Promise<boolean> {
				// Wspólny adres konta należy do użytkownika. Usuwamy tylko lokalne powiązanie.
				delete this.getWorkflowStaticData('node').registeredUrl;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const res = this.getResponseObject();
		const headers = this.getHeaderData() as Record<string, string | undefined>;
		const events = this.getNodeParameter('events', []) as string[];
		const options = this.getNodeParameter('options', {}) as { verifySignature?: boolean; dataOnly?: boolean };
		const verify = options.verifySignature !== false;

		const rawBody = getRawBody(req);

		if (verify) {
			const credentials = await this.getCredentials('przypominamyApi');
			const secret = String(credentials.webhookSecret ?? '').trim();
			if (!secret) {
				res.status(500).json({
					error: 'Missing webhook secret. Copy it from the Webhook page to your n8n credentials and retry.',
				});
				return { noWebhookResponse: true };
			}
			const check = verifySignature(headers['x-przypominamy-signature'], rawBody, secret);
			if (!check.ok) {
				res.status(401).json({ error: check.reason });
				return { noWebhookResponse: true };
			}
		}

		let payload: IDataObject;
		try {
			payload = (typeof req.body === 'object' && req.body !== null ? req.body : JSON.parse(rawBody)) as IDataObject;
		} catch {
			res.status(400).json({ error: 'Invalid JSON' });
			return { noWebhookResponse: true };
		}

		const type = String(payload.type ?? headers['x-przypominamy-event'] ?? '');
		if (events.length > 0 && !events.includes(type)) {
			// Potwierdzamy odbiór, żeby bramka nie ponawiała, ale nie uruchamiamy workflow.
			res.status(200).json({ ok: true, ignored: type });
			return { noWebhookResponse: true };
		}

		const out = options.dataOnly ? ((payload.data as IDataObject) ?? {}) : payload;
		const meta: IDataObject = {};
		if (headers['x-przypominamy-delivery']) meta.delivery_id = headers['x-przypominamy-delivery'];

		return {
			workflowData: [this.helpers.returnJsonArray(options.dataOnly ? { ...out, event: type, ...meta } : { ...out, ...meta })],
		};
	}
}

function getRawBody(req: { rawBody?: Buffer | string; body?: unknown }): string {
	if (req.rawBody !== undefined && req.rawBody !== null) {
		return Buffer.isBuffer(req.rawBody) ? req.rawBody.toString('utf8') : String(req.rawBody);
	}
	// n8n zawsze przekazuje rawBody dla webhooków; poniżej tylko awaryjnie (JSON bez spacji jak w bramce).
	if (typeof req.body === 'string') return req.body;
	return JSON.stringify(req.body ?? '');
}

export function verifySignature(
	header: string | undefined,
	rawBody: string,
	secret: string,
	nowSeconds = Math.floor(Date.now() / 1000),
): { ok: true } | { ok: false; reason: string } {
	if (!header) return { ok: false, reason: 'Missing X-Przypominamy-Signature header' };

	let t: number | undefined;
	const sigs: string[] = [];
	for (const part of header.split(',')) {
		const [k, v] = part.trim().split('=', 2);
		if (k === 't' && v) t = Number(v);
		if (k === 'v1' && v) sigs.push(v.toLowerCase());
	}
	if (!t || !Number.isFinite(t) || sigs.length === 0) {
		return { ok: false, reason: 'Invalid signature format. Expected t=<unix>,v1=<hex>.' };
	}
	if (Math.abs(nowSeconds - t) > MAX_AGE_SECONDS) {
		return { ok: false, reason: `Signature timestamp outside the ${MAX_AGE_SECONDS} s window` };
	}

	const expected = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');
	const expectedBuf = Buffer.from(expected, 'hex');
	for (const s of sigs) {
		if (!/^[0-9a-f]+$/.test(s)) continue;
		const got = Buffer.from(s, 'hex');
		if (got.length === expectedBuf.length && timingSafeEqual(got, expectedBuf)) return { ok: true };
	}
	return { ok: false, reason: 'Invalid webhook signature' };
}
