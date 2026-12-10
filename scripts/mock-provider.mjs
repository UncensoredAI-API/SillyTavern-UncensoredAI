import http from 'node:http';

const port = Number(process.env.UAI_TEST_PROVIDER_PORT ?? 18422);
const records = [];
const models = ['DeepSeek_V4.1_Flash_1017_Fast_Uncensored', 'GLM_5.3_Flash_Uncensored'];
const reply = 'UncensoredAI integration test passed.';

function json(response, status, body) {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(body));
}

const server = http.createServer(async (request, response) => {
    const path = new URL(request.url, `http://127.0.0.1:${port}`).pathname;
    if (path === '/health') return json(response, 200, { records });
    const expectedKey = path.startsWith('/other/') ? 'other-provider-test-key' : 'uncensoredai-test-key';
    let raw = '';
    for await (const chunk of request) raw += chunk;
    let body;
    try {
        body = raw ? JSON.parse(raw) : {};
    } catch {
        return json(response, 400, { error: { message: 'Invalid JSON' } });
    }
    const authorized = request.headers.authorization === `Bearer ${expectedKey}`;
    records.push({
        method: request.method,
        path,
        authorized,
        key: request.headers.authorization === 'Bearer uncensoredai-test-key' ? 'uncensoredai-test'
            : request.headers.authorization === 'Bearer other-provider-test-key' ? 'other-provider-test'
                : request.headers.authorization ? 'unexpected' : 'none',
        model: body.model,
        stream: body.stream === true,
        messages: Array.isArray(body.messages) ? body.messages.length : 0,
        max_tokens: body.max_tokens,
        max_completion_tokens: body.max_completion_tokens,
    });
    if (!authorized) return json(response, 401, { error: { message: 'Choose the test key for this endpoint.', type: 'invalid_api_key' } });
    if (request.method === 'GET' && path.endsWith('/models')) {
        return json(response, 200, { object: 'list', data: models.map(id => ({ id, object: 'model', owned_by: 'UncensoredAI test fixture' })) });
    }
    if (request.method !== 'POST' || !path.endsWith('/chat/completions')) {
        return json(response, 404, { error: { message: 'Unknown test endpoint' } });
    }
    const base = { id: 'chatcmpl-uncensoredai-test', created: Math.floor(Date.now() / 1000), model: body.model };
    const usage = { prompt_tokens: 10, completion_tokens: 8, total_tokens: 18 };
    if (!body.stream) {
        return json(response, 200, {
            ...base,
            object: 'chat.completion',
            choices: [{ index: 0, message: { role: 'assistant', content: reply }, finish_reason: 'stop' }],
            usage,
        });
    }
    response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    for (const content of ['UncensoredAI ', 'integration ', 'test ', 'passed.']) {
        response.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [{ index: 0, delta: { content }, finish_reason: null }] })}\n\n`);
    }
    response.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`);
    response.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [], usage })}\n\n`);
    response.end('data: [DONE]\n\n');
});

server.listen(port, '127.0.0.1', () => {
    console.log(`Test provider: http://127.0.0.1:${port}/v1`);
    console.log('Test key: uncensoredai-test-key (not a real API key)');
});
