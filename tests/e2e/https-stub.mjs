// Serves the YouTube stub over HTTPS with a throwaway self-signed certificate (needs openssl).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { respond } from './youtube-stub.mjs';

export async function startStub(port) {
  const dir = mkdtempSync(join(tmpdir(), 'bl-cert-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=www.youtube.com',
    '-addext', 'subjectAltName=DNS:www.youtube.com,DNS:m.youtube.com', '-keyout', join(dir, 'key.pem'), '-out', join(dir, 'cert.pem')], { stdio: 'ignore' });
  const server = createServer({ key: readFileSync(join(dir, 'key.pem')), cert: readFileSync(join(dir, 'cert.pem')) }, (request, response) => {
    const { status, headers, body } = respond(`https://${request.headers.host?.split(':')[0] || 'www.youtube.com'}${request.url}`);
    response.writeHead(status, headers);
    response.end(body);
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
  return { close: () => { server.close(); rmSync(dir, { recursive: true, force: true }); } };
}
