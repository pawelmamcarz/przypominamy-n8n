import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['contact'], operation } });

export const contactOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['contact'] } },
		options: [
			{ name: 'Create or Update', value: 'upsert', action: 'Create or update a contact', description: 'Create a new record, or update the current one if it already exists (upsert)' },
			{ name: 'List', value: 'list', action: 'List contacts', description: 'GET /v1/contacts' },
			{ name: 'Remove', value: 'delete', action: 'Delete contact', description: 'DELETE /v1/contacts/{ID}' },
		],
		default: 'upsert',
	},
];

export const contactFields: INodeProperties[] = [
	// ── upsert ───────────────────────────────────────────────────────────
	{
		displayName: 'Phone Number',
		name: 'msisdn',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+48600100200',
		displayOptions: show(['upsert']),
		description: 'Phone number. If it already exists, the matching contact is updated.',
	},
	{
		displayName: 'Contact Fields',
		name: 'contactFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show(['upsert']),
		options: [
			{
				displayName: 'Custom Fields',
				name: 'fields',
				type: 'json',
				default: '{}',
				placeholder: '{ "office": "3", "doctor": "Dr Smith" }',
				description: 'JSON object with up to 20 custom fields. Use {{key}} in the message.',
			},
			{ displayName: 'Email', name: 'email', type: 'string', default: '', placeholder: 'name@email.com' },
			{ displayName: 'First Name', name: 'firstName', type: 'string', default: '' },
			{
				displayName: 'Groups',
				name: 'groups',
				type: 'string',
				default: '',
				placeholder: 'VIP, Patients 2026',
				description: 'Comma-separated group names or IDs. Replaces current memberships and creates missing groups by name.',
			},
			{ displayName: 'Last Name', name: 'lastName', type: 'string', default: '' },
		],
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
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Search by number, first name, last name or email',
			},
			{
				displayName: 'Group ID',
				name: 'groupId',
				type: 'string',
				default: '',
				placeholder: 'gr_…',
			},
			{
				displayName: 'Cursor',
				name: 'cursor',
				type: 'string',
				default: '',
				description: 'The next_cursor value from the previous page',
			},
		],
	},

	// ── delete ───────────────────────────────────────────────────────────
	{
		displayName: 'Contact ID',
		name: 'contactId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'ct_…',
		displayOptions: show(['delete']),
	},
];
