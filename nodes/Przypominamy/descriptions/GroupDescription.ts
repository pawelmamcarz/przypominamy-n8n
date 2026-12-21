import type { INodeProperties } from 'n8n-workflow';

const show = (operation: string[]) => ({ show: { resource: ['group'], operation } });

export const groupOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['group'] } },
		options: [
			{ name: 'List', value: 'list', action: 'List groups', description: 'GET /v1/groups' },
			{ name: 'Create', value: 'create', action: 'Create a group', description: 'POST /v1/groups' },
			{ name: 'Add Contacts', value: 'addContacts', action: 'Add contacts to group', description: 'POST /v1/groups/{ID}/contacts' },
		],
		default: 'list',
	},
];

export const groupFields: INodeProperties[] = [
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'VIP',
		displayOptions: show(['create']),
		description: 'Unique case-insensitive name, up to 80 characters',
	},
	{
		displayName: 'Group ID',
		name: 'groupId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'gr_…',
		displayOptions: show(['addContacts']),
	},
	{
		displayName: 'Phone Numbers',
		name: 'msisdns',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+48600100200, +48600100201',
		displayOptions: show(['addContacts']),
		description: 'Up to 500 comma-separated numbers. Missing contacts are created.',
	},
];
