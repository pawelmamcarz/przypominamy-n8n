const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const test = require('node:test');
const { LoggerProxy, NodeApiError } = require('n8n-workflow');
const { Przypominamy } = require('../dist/nodes/Przypominamy/Przypominamy.node');
const { PrzypominamyTrigger } = require('../dist/nodes/PrzypominamyTrigger/PrzypominamyTrigger.node');

const node = { name: 'Przypominamy.com', type: 'przypominamy', parameters: {} };

test('wszystkie trzy listy mają angielski opis limitu wyników', () => {
  const fields = new Przypominamy().description.properties.filter(p => p.name === 'limit');
  assert.equal(fields.length, 3);
  for (const field of fields) assert.equal(field.description, 'Max number of results to return');
});

function execute(operation, params, response = { statusCode: 200, body: {}, headers: {} }) {
  const calls = [];
  const result = new Przypominamy().execute.call({
    getNode: () => node,
    getInputData: () => [{ json: {} }],
    getNodeParameter: (key, _index, fallback) => ({ resource: 'message', operation, ...params }[key] ?? fallback),
    getCredentials: async () => ({}),
    continueOnFail: () => false,
    helpers: { httpRequestWithAuthentication: async (_credential, request) => { calls.push(request); return response; } },
  });
  return { calls, result };
}

test('klucz ponad 128 znaków wstrzymuje wysyłkę bez modyfikacji wartości', async () => {
  const idempotencyKey = 'a'.repeat(129);
  const additionalFields = { idempotencyKey };
  for (const operation of ['sendSms', 'sendVoice']) {
    const { calls, result } = execute(operation, { to: '+48600100200', text: 'Hej', additionalFields });
    await assert.rejects(result, /Limit the idempotency key to 128 characters/);
    assert.equal(calls.length, 0);
    assert.equal(additionalFields.idempotencyKey, idempotencyKey);
  }
});

test('zapisane ustawienie tries trafia do API jako try, a klucz zachowuje pełną wartość', async () => {
  const key = 'op-' + 'a'.repeat(125);
  const { calls, result } = execute('sendVoice', { to: '+48600100200', text: 'Hej', tries: 3, additionalFields: { idempotencyKey: key } });
  await result;
  assert.equal(calls[0].headers['Idempotency-Key'], key);
  assert.equal(calls[0].body.try, 3);
  assert.equal('tries' in calls[0].body, false);
});

test('historia pozwala wybrać WhatsApp i brak potwierdzenia', async () => {
  const filters = new Przypominamy().description.properties.find((property) => property.name === 'filters');
  assert.ok(filters.options.find((field) => field.name === 'status').options.some((option) => option.value === 'unknown'));
  assert.ok(filters.options.find((field) => field.name === 'type').options.some((option) => option.value === 'whatsapp'));
  const { calls, result } = execute('list', { filters: { status: 'unknown', type: 'whatsapp' } });
  await result;
  assert.deepEqual(calls[0].qs, { limit: 50, status: 'unknown', type: 'whatsapp' });
});

test('pośrednik zwracający HTML: krótki błąd HTTP i ograniczona diagnostyka', async (t) => {
  const entries = [];
  const noop = () => {};
  LoggerProxy.init({ debug: (message, meta) => entries.push({ message, meta }), info: noop, warn: noop, error: noop });
  t.after(() => LoggerProxy.init({ debug: noop, info: noop, warn: noop, error: noop }));
  const body = '<html>' + 'x'.repeat(500) + '</html>';
  const { result } = execute('sendSms', { to: '+48600100200', text: 'Hej' }, {
    statusCode: 502, body, headers: { 'x-request-id': 'req_502' },
  });
  await assert.rejects(result, (error) => {
    assert.equal(error.httpCode, '502');
    assert.match(error.message, /API error \(HTTP 502\)/);
    assert.match(error.description, /req_502.*check the dashboard/);
    assert.doesNotMatch(error.message + error.description, /<html>/);
    return true;
  });
  assert.equal(entries[0].meta.excerpt, body.slice(0, 256));
});

test('awaria loggera zachowuje NodeApiError i krótki komunikat tekstowy API', async (t) => {
  let calls = 0;
  const noop = () => {};
  LoggerProxy.init({
    debug: () => { calls++; throw new Error('Logger niedostępny'); }, info: noop, warn: noop, error: noop,
  });
  t.after(() => LoggerProxy.init({ debug: noop, info: noop, warn: noop, error: noop }));
  const text = 'Limit żądań został przekroczony. '.padEnd(200, 'x');
  const { result } = execute('list', {}, {
    statusCode: 429, body: text, headers: { 'x-request-id': 'req_429', 'retry-after': '30' },
  });
  await assert.rejects(result, (error) => {
    assert.ok(error instanceof NodeApiError);
    assert.equal(error.httpCode, '429');
    assert.equal(error.message, text);
    assert.match(error.description, /req_429.*retry in 30 s/);
    return true;
  });
  assert.equal(calls, 1);
});

test('długi tekst i krótki HTML pozostają poza komunikatem API', async () => {
  for (const body of ['x'.repeat(201), '<p>Awaria</p>']) {
    const { result } = execute('list', {}, { statusCode: 502, body, headers: {} });
    await assert.rejects(result, { message: 'API error (HTTP 502)' });
  }
});

function webhook(secret, payload) {
  const rawBody = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', secret || 'whsec_test').update(`${timestamp}.${rawBody}`).digest('hex');
  const response = {};
  const trigger = new PrzypominamyTrigger();
  const events = trigger.description.properties.find((property) => property.name === 'events').options;
  assert.ok(events.some((event) => event.value === 'email.status'));
  const result = trigger.webhook.call({
    getRequestObject: () => ({ rawBody, body: payload }),
    getResponseObject: () => ({ status: (status) => ({ json: (body) => Object.assign(response, { status, body }) }) }),
    getHeaderData: () => ({ 'x-przypominamy-signature': `t=${timestamp},v1=${signature}` }),
    getNodeParameter: (key, fallback) => key === 'events' ? ['email.status'] : fallback,
    getCredentials: async () => ({ webhookSecret: secret }),
    helpers: { returnJsonArray: (data) => [{ json: data }] },
  });
  return { response, result };
}

test('trigger przepuszcza podpisany email.status i potwierdza zdarzenie poza filtrem', async () => {
  const email = { type: 'email.status', data: { id: 'em_1', status: 'delivered', reference: null } };
  const { result } = webhook('whsec_test', email);
  assert.deepEqual(await result, { workflowData: [[{ json: email }]] });
  const other = webhook('whsec_test', { type: 'message.delivered' });
  assert.deepEqual(await other.result, { noWebhookResponse: true });
  assert.equal(other.response.status, 200);
});

test('trigger bez sekretu podaje ścieżkę do ustawień i nie uruchamia workflow', async () => {
  const { result, response } = webhook('', { type: 'email.status' });
  assert.deepEqual(await result, { noWebhookResponse: true });
  assert.equal(response.status, 500);
  assert.match(response.body.error, /Webhook page to your n8n credentials/);
  assert.doesNotMatch(response.body.error, /wyłącz/);
});

test('aktywacja sprawdza adres, a wyłączenie zachowuje webhook konta', async () => {
  const hooks = new PrzypominamyTrigger().webhookMethods.default;
  const data = {};
  const url = 'https://example.org/hook';
  let remote = 'https://example.org/other';
  const ctx = {
    getNode: () => node, getMode: () => 'trigger',
    getWorkflowStaticData: () => data, getNodeWebhookUrl: () => url,
    getCredentials: async () => ({webhookSecret:'example'}), getNodeParameter: () => ({}),
    helpers: {httpRequestWithAuthentication: async (_, req) => {
      assert.equal(req.method, 'GET');
      return {webhook_url: remote};
    }},
  };
  await assert.rejects(hooks.create.call(ctx), /Production URL/);
  assert.equal(await hooks.checkExists.call(ctx), false);
  remote = url;
  await hooks.create.call(ctx);
  assert.equal(await hooks.checkExists.call(ctx), true);
  await hooks.delete.call(ctx);
  assert.deepEqual(data, {});
});
