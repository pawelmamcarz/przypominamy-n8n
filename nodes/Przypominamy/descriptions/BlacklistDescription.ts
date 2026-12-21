import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['blacklist'], operation } });

export const blacklistOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['blacklist'] } },
		options: [
			{ name: 'Add', value: 'add', action: 'Add numbers to the blacklist', description: 'POST /v1/blacklist' },
			{ name: 'Remove', value: 'remove', action: 'Remove number from the blacklist', description: 'DELETE /v1/blacklist/{msisdn}' },
			{ name: 'List', value: 'list', action: 'List blacklisted numbers', description: 'GET /v1/blacklist' },
		],
		default: 'add',
	},
];

export const blacklistFields: INodeProperties[] = [
	{
		displayName: 'Phone Numbers',
		name: 'msisdns',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+48600100200, +48600100201',
		displayOptions: show(['add']),
		description: 'Enter up to 1000 comma-separated numbers. Messages to blacklisted recipients are rejected at no charge.',
	},
	{
		displayName: 'Reason',
		name: 'reason',
		type: 'string',
		default: '',
		placeholder: 'reklamacja',
		displayOptions: show(['add']),
		description: 'Up to 120 characters. Defaults to "manual".',
	},
	{
		displayName: 'Expires At',
		name: 'expiresAt',
		type: 'dateTime',
		default: '',
		displayOptions: show(['add']),
		description: 'Optional date and time when the entry expires',
	},
	{
		displayName: 'Phone Number',
		name: 'msisdn',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+48600100200',
		displayOptions: show(['remove']),
	},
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
		displayName: 'Cursor',
		name: 'cursor',
		type: 'string',
		default: '',
		displayOptions: show(['list']),
		description: 'The next_cursor value from the previous page',
	},
];
