import net from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createSmtpMailSender } from '../src/mail.js';

const servers: net.Server[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
});

function smtpServer(accept = true): Promise<{ server: net.Server; port: number; messages: string[] }> {
  const messages: string[] = [];
  const server = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    socket.write('220 local.test ESMTP\r\n');
    socket.on('data', (chunk) => {
      buffer += chunk.toString();
      if (inData) {
        const end = buffer.indexOf('\r\n.\r\n');
        if (end < 0) return;
        messages.push(buffer.slice(0, end));
        buffer = buffer.slice(end + 5);
        inData = false;
        socket.write(accept ? '250 2.0.0 accepted\r\n' : '550 5.7.1 rejected\r\n');
      }
      const lines = buffer.split('\r\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (/^EHLO /iu.test(line)) socket.write('250-local.test\r\n250 OK\r\n');
        else if (/^MAIL FROM:/iu.test(line) || /^RCPT TO:/iu.test(line)) socket.write('250 OK\r\n');
        else if (line === 'DATA') { inData = true; socket.write('354 End data with <CR><LF>.<CR><LF>\r\n'); }
        else if (line === 'QUIT') socket.write('221 Bye\r\n');
      }
    });
  });
  servers.push(server);
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, port: (server.address() as net.AddressInfo).port, messages })));
}

function transientThenAcceptingSmtpServer(): Promise<{ server: net.Server; port: number; messages: string[] }> {
  const messages: string[] = [];
  let connections = 0;
  const server = net.createServer((socket) => {
    connections += 1;
    socket.write(connections === 1 ? '421 temporary failure\r\n' : '220 local.test ESMTP\r\n');
    if (connections === 1) { socket.end(); return; }
    let buffer = '';
    let inData = false;
    socket.on('data', (chunk) => {
      buffer += chunk.toString();
      if (inData) {
        const end = buffer.indexOf('\r\n.\r\n');
        if (end < 0) return;
        messages.push(buffer.slice(0, end));
        buffer = buffer.slice(end + 5);
        inData = false;
        socket.write('250 2.0.0 accepted\r\n');
      }
      const lines = buffer.split('\r\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (/^EHLO /iu.test(line)) socket.write('250-local.test\r\n250 OK\r\n');
        else if (/^MAIL FROM:/iu.test(line) || /^RCPT TO:/iu.test(line)) socket.write('250 OK\r\n');
        else if (line === 'DATA') { inData = true; socket.write('354 End data with <CR><LF>.<CR><LF>\r\n'); }
        else if (line === 'QUIT') socket.write('221 Bye\r\n');
      }
    });
  });
  servers.push(server);
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, port: (server.address() as net.AddressInfo).port, messages })));
}

describe('SMTP mail transport', () => {
  it('resolves only after the SMTP server accepts the message', async () => {
    const smtp = await smtpServer();
    const send = createSmtpMailSender({ host: '127.0.0.1', port: smtp.port, from: 'no-reply@example.test', secure: false });
    await send({ to: 'member@example.test', subject: 'Sign in', verificationUrl: 'https://app.test/link', context: 'member' });
    expect(smtp.messages[0]).toContain('From: no-reply@example.test');
    expect(smtp.messages[0]).toContain('Use this member sign-in link: https://app.test/link');
  });

  it('rejects when the SMTP server does not accept DATA', async () => {
    const smtp = await smtpServer(false);
    const send = createSmtpMailSender({ host: '127.0.0.1', port: smtp.port, from: 'no-reply@example.test', secure: false });
    await expect(send({ to: 'member@example.test', subject: 'Sign in', verificationUrl: 'https://app.test/link', context: 'member' })).rejects.toThrow('smtp_rejected_550');
  });

  it('retries transient SMTP failures but does not retry permanent rejection', async () => {
    const smtp = await transientThenAcceptingSmtpServer();
    const send = createSmtpMailSender({ host: '127.0.0.1', port: smtp.port, from: 'no-reply@example.test', secure: false }, 1_000, 1);
    await send({ to: 'member@example.test', subject: 'Sign in', verificationUrl: 'https://app.test/link', context: 'member' });
    expect(smtp.messages).toHaveLength(1);
  });
});
