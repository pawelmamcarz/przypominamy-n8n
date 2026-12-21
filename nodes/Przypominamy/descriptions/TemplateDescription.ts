import type { INodeProperties } from 'n8n-workflow';

export const templateOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['template'] } },
		options: [
			{ name: 'List', value: 'list', action: 'List templates', description: 'GET /v1/templates' },
		],
		default: 'list',
	},
];

export const templateFields: INodeProperties[] = [];
