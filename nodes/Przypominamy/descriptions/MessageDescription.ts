import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['message'], operation } });
const idempotencyKeyDescription = 'Use up to 128 characters. Repeating the same request with this key replays the saved result for 24 hours. Check the history after that. Keep the key until any uncertain result is resolved.';

export const messageOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['message'] } },
		options: [
			{ name: 'Cancel', value: 'cancel', action: 'Cancel a scheduled message', description: 'DELETE /v1/messages/{ID}' },
			{ name: 'Get', value: 'get', action: 'Get a message', description: 'GET /v1/messages/{ID}' },
			{ name: 'List', value: 'list', action: 'List messages', description: 'GET /v1/messages' },
			{ name: 'Send SMS', value: 'sendSms', action: 'Send SMS', description: 'POST /v1/messages' },
			{ name: 'Send Voice Message', value: 'sendVoice', action: 'Send voice message', description: 'POST /v1/voice (TTS)' },
		],
		default: 'sendSms',
	},
];

const scheduleFields: INodeProperties[] = [
	{
		displayName: 'Purpose',
		name: 'purpose',
		type: 'string',
		default: '',
		placeholder: 'Appointment reminder',
		description: 'Describe the purpose in 5 to 200 characters. Required for accounts subject to new-account safeguards.',
	},
	{
		displayName: 'Sender Name',
		name: 'from',
		type: 'string',
		default: '',
		placeholder: 'PRZYPOMINAM',
		description: 'Select an active name from Account > Senders. Leave blank for the default sender.',
	},
	{
		displayName: 'Send At',
		name: 'sendAt',
		type: 'dateTime',
		default: '',
		description: 'Schedule up to 90 days ahead. Leave blank to send immediately.',
	},
	{
		displayName: 'Send Window',
		name: 'sendWindow',
		type: 'string',
		default: '',
		placeholder: '08:00-20:00',
		description: 'Use HH:MM-HH:MM in Polish local time. Messages outside the window wait for its next start.',
	},
	{
		displayName: 'Valid Until',
		name: 'expiresAt',
		type: 'dateTime',
		default: '',
		description: 'Set a time from 15 minutes to 72 hours after sending. Messages expire after this time.',
	},
	{
		displayName: 'Reference',
		name: 'reference',
		type: 'string',
		default: '',
		placeholder: 'wizyta-4711',
		description: 'Your own identifier for filtering message history and matching webhook events',
	},
];

export const messageFields: INodeProperties[] = [
	// ── Pola wspólne dla sendSms i sendVoice ──────────────────────────────
	{
		displayName: 'Recipient',
		name: 'to',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+48600100200, +48600100201 or group:VIP',
		displayOptions: show(['sendSms', 'sendVoice']),
		description:
			'Enter up to 500 comma-separated phone numbers or one contact group (group:Name or group:gr_…). Numbers without a country prefix are treated as Polish.',
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
		placeholder: 'Your appointment is tomorrow at 10 AM.',
		displayOptions: show(['sendSms']),
		description:
			'Use {{imie}}, {{nazwisko}}, {{email}} or {{custom_field}} for contacts, {{opt_out}} for an unsubscribe link, and {{link:https://…}} for tracking. Alternatively, select a template in Additional Fields.',
	},
	{
		displayName: 'Text to Speech',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
		placeholder: 'Hello, your appointment is tomorrow at ten.',
		displayOptions: show(['sendVoice']),
		description: 'Text to read aloud, up to 600 characters',
	},
	{
		displayName: 'Voice',
		name: 'lector',
		type: 'options',
		options: [
			{ name: 'Ewa', value: 'ewa' },
			{ name: 'Jacek', value: 'jacek' },
			{ name: 'Jan', value: 'jan' },
			{ name: 'Maja', value: 'maja' },
		],
		default: 'ewa',
		displayOptions: show(['sendVoice']),
	},
	{
		displayName: 'Call Attempts',
		name: 'tries',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 6 },
		default: 1,
		displayOptions: show(['sendVoice']),
		description: 'Choose between 1 and 6 attempts',
	},
	{
		displayName:
			'For accounts created on or after November 2, 2026, set Purpose in Additional Fields during the first seven days and until the first payment to avoid a 400 response.',
		name: 'purposeNotice',
		type: 'notice',
		default: '',
		displayOptions: show(['sendSms', 'sendVoice']),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show(['sendSms']),
		options: [
			...scheduleFields,
			{
				displayName: 'Priority SMS',
				name: 'priority',
				type: 'boolean',
				default: false,
				description: 'Whether to use the priority queue for alerts or one-time codes. The SMS rate doubles.',
			},
			{
				displayName: 'Template ID',
				name: 'templateId',
				type: 'string',
				default: '',
				placeholder: 'tpl_…',
				description: 'Use an SMS template instead of text. Supply values for {{key}} in Template Parameters.',
			},
			{
				displayName: 'Template Parameters',
				name: 'params',
				type: 'json',
				default: '{}',
				placeholder: '{ "time": "tomorrow at 10 AM" }',
				description: 'JSON object with values for {{key}} placeholders in the template',
			},
			{
				displayName: 'Idempotency Key',
				name: 'idempotencyKey',
				type: 'string',
				default: '',
				description: idempotencyKeyDescription,
			},
		],
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show(['sendVoice']),
		options: [
			...scheduleFields.filter((field) => field.name !== 'from'),
			{
				displayName: 'Template ID',
				name: 'templateId',
				type: 'string',
				default: '',
				placeholder: 'tpl_…',
				description: 'Use a voice template from the dashboard instead of text',
			},
			{
				displayName: 'Template Parameters',
				name: 'params',
				type: 'json',
				default: '{}',
				description: 'JSON object with values for {{key}} placeholders in the template',
			},
			{
				displayName: 'Idempotency Key',
				name: 'idempotencyKey',
				type: 'string',
				default: '',
				description: idempotencyKeyDescription,
			},
		],
	},

	// ── get / cancel ─────────────────────────────────────────────────────
	{
		displayName: 'Message ID',
		name: 'messageId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'msg_…',
		displayOptions: show(['get', 'cancel']),
	},

	// ── list ─────────────────────────────────────────────────────────────
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		displayOptions: show(['list']),
		description: 'Max number of results to return',
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show(['list']),
		options: [
			{
				displayName: 'Cursor',
				name: 'cursor',
				type: 'string',
				default: '',
				description: 'The next_cursor value from the previous page',
			},
			{
				displayName: 'Recipient',
				name: 'to',
				type: 'string',
				default: '',
				placeholder: '+48600100200',
			},
			{
				displayName: 'Reference',
				name: 'reference',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Cancelled', value: 'cancelled' },
					{ name: 'Delivered', value: 'delivered' },
					{ name: 'Expired', value: 'expired' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Queued', value: 'queued' },
					{ name: 'Rejected', value: 'rejected' },
					{ name: 'Scheduled', value: 'scheduled' },
					{ name: 'Sent', value: 'sent' },
					{ name: 'Undelivered', value: 'undelivered' },
					{ name: 'Unknown', value: 'unknown', description: 'Check the message status before retrying' },
				],
				default: 'delivered',
			},
			{
				displayName: 'Type',
				name: 'type',
				type: 'options',
				options: [
					{ name: 'SMS', value: 'sms' },
					{ name: 'MMS', value: 'mms' },
					{ name: 'Voice (VMS)', value: 'vms' },
					{ name: 'WhatsApp', value: 'whatsapp' },
				],
				default: 'sms',
			},
		],
	},
];
