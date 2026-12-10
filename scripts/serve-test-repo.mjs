import { execFileSync } from 'node:child_process';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../.test-output/repo-server', import.meta.url));
const port = Number(process.env.UAI_TEST_GIT_PORT ?? 18423);

const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);
    if (!['GET', 'POST'].includes(request.method)
        || !/^\/SillyTavern-UncensoredAI\.git\/(info\/refs|git-upload-pack|HEAD)$/.test(url.pathname)
        || url.searchParams.get('service') === 'git-receive-pack') {
        response.writeHead(404).end();
        return;
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > 1024 * 1024) { response.writeHead(413).end(); return; }
        chunks.push(chunk);
    }
    const input = Buffer.concat(chunks);
    try {
        const output = execFileSync('git', ['http-backend'], {
            input,
            maxBuffer: 8 * 1024 * 1024,
            timeout: 15000,
            env: {
                ...process.env,
                GIT_PROJECT_ROOT: root,
                GIT_HTTP_EXPORT_ALL: '1',
                REQUEST_METHOD: request.method,
                PATH_INFO: url.pathname,
                QUERY_STRING: url.search.slice(1),
                CONTENT_TYPE: request.headers['content-type'] ?? '',
                CONTENT_LENGTH: String(input.length),
                HTTP_GIT_PROTOCOL: request.headers['git-protocol'] ?? '',
                REMOTE_ADDR: '127.0.0.1',
            },
        });
        const boundary = output.indexOf('\r\n\r\n');
        if (boundary < 0) throw new Error('Invalid Git CGI response');
        let status = 200;
        for (const header of output.subarray(0, boundary).toString().split('\r\n')) {
            const split = header.indexOf(':');
            const name = header.slice(0, split);
            const value = header.slice(split + 1).trim();
            if (name.toLowerCase() === 'status') status = Number.parseInt(value, 10);
            else response.setHeader(name, value);
        }
        response.writeHead(status).end(output.subarray(boundary + 4));
    } catch (error) {
        console.error(error.message);
        response.writeHead(500).end('Local Git fixture failed.');
    }
});

server.listen(port, '127.0.0.1', () => console.log(`Read-only test Git server: http://127.0.0.1:${port}/SillyTavern-UncensoredAI.git`));
