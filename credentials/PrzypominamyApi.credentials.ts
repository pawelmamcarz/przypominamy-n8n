import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class PrzypominamyApi implements ICredentialType {
	name = 'przypominamyApi';

	displayName = 'Przypominamy.com API';

	documentationUrl = 'https://przypominamy.com/integracje/n8n';

	icon = { light: 'file:../nodes/Przypominamy/przypominamy.svg', dark: 'file:../nodes/Przypominamy/przypominamy.svg' } as const;

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			placeholder: 'pk_live_…',
			description:
				'Create the key at app.przypominamy.com. Test keys only send to verified numbers.',
		},
		{
			displayName: 'Webhook Secret',
			name: 'webhookSecret',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			placeholder: 'whsec_…',
			description:
				'Signing secret from the Webhook page. Required by the trigger to verify the X-Przypominamy-Signature header.',
		},
		{
			displayName: 'API URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.przypominamy.com',
			description: 'Keep the default URL unless you operate your own gateway',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/v1/account',
			method: 'GET',
		},
	};
}
