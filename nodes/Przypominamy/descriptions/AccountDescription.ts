import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['account'], operation } });

export const accountOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{ name: 'Get', value: 'get', action: 'Get account', description: 'Get the balance, rates, mode and sender name' },
			{ name: 'Senders', value: 'senders', action: 'List sender names', description: 'Get active sender names' },
			{ name: 'Report', value: 'report', action: 'Get delivery report', description: 'Get results by day or month, type and status' },
			{ name: 'Check Number (HLR)', value: 'lookup', action: 'Check number availability', description: 'Check whether the number is active on the network. A lookup fee applies.' },
		],
		default: 'get',
	},
];

export const accountFields: INodeProperties[] = [
	{
		displayName: 'From',
		name: 'from',
		type: 'dateTime',
		default: '',
		displayOptions: show(['report']),
		description: 'Start of the range. Defaults to 30 days before the end.',
	},
	{
		displayName: 'To',
		name: 'to',
		type: 'dateTime',
		default: '',
		displayOptions: show(['report']),
		description: 'End of the range. Defaults to now. Maximum range is 366 days.',
	},
	{
		displayName: 'Group By',
		name: 'group',
		type: 'options',
		options: [
			{ name: 'Day', value: 'day' },
			{ name: 'Month', value: 'month' },
		],
		default: 'day',
		displayOptions: show(['report']),
	},
	{
		displayName: 'Phone Number',
		name: 'msisdn',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+48600100200',
		displayOptions: show(['lookup']),
		description: 'The lookup fee is deducted from the account balance. Results are cached for 24 hours per number.',
	},
];
