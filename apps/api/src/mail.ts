import net from 'node:net';
import tls from 'node:tls';

export type SmtpConfig = { host: string; port: number; user?: string; password?: string; from: string; secure: boolean };
export type SmtpMessage = { to: string; subject: string; verificationUrl?: string; text?: string; context?: 'member' | 'admin' | 'contact' };
type Socket = net.Socket | tls.TLSSocket;

function header(value: string): string {
  return value.replace(/[\r\n]/gu, ' ').trim();
}

function body(message: SmtpMessage, from: string): string {
  const context = message.context === 'admin' ? 'administrator' : message.context === 'member' ? 'member' : 'contact';
  return [
    `To: ${header(message.to)}`,
    `From: ${header(from)}`,
    `Subject: ${header(message.subject)}`,
    'Content-Type: text/plain; charset=utf-8',
    'MIME-Version: 1.0',
    '',
    message.text || `Use this ${context} sign-in link: ${message.verificationUrl || ''}`,
    '',
  ].join('\r\n');
}

function readResponse(socket: Socket, timeoutMs: number): Promise<{ code: number; text: string }> {
  return new Promise((resolve, reject) => {
    let buffer = '';
    let timer: NodeJS.Timeout;
    const cleanup = () => { clearTimeout(timer); socket.off('data', onData); socket.off('error', onError); socket.off('close', onClose); };
    const finish = (error?: Error, result?: { code: number; text: string }) => { cleanup(); error ? reject(error) : resolve(result!); };
    const onData = (chunk: Buffer | string) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/u);
      buffer = lines.pop() || '';
      const complete = lines.filter((line) => /^\d{3} ?/u.test(line));
      if (complete.length === 0) return;
      const last = complete[complete.length - 1];
      if (last[3] === '-') return;
      finish(undefined, { code: Number(last.slice(0, 3)), text: complete.join('\n') });
    };
    const onError = () => finish(new Error('smtp_connection_failed'));
    const onClose = () => finish(new Error('smtp_connection_closed'));
    timer = setTimeout(() => finish(new Error('smtp_timeout')), timeoutMs);
    socket.on('data', onData); socket.once('error', onError); socket.once('close', onClose);
  });
}

async function command(socket: Socket, value: string, timeoutMs: number, expected: number[]): Promise<void> {
  socket.write(`${value}\r\n`);
  const result = await readResponse(socket, timeoutMs);
  if (!expected.includes(result.code)) throw new Error(`smtp_rejected_${result.code}`);
}

function retryableSmtpError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : '';
  return message === 'smtp_timeout'
    || message === 'smtp_connection_failed'
    || message === 'smtp_connection_closed'
    || /^smtp_rejected_4\d\d$/u.test(message);
}

export function createSmtpMailSender(config: SmtpConfig, timeoutMs = 15_000, maxRetries = 2): (message: SmtpMessage) => Promise<void> {
  if (!config.host || !config.from || (config.user && !config.password) || (!config.user && config.password)) throw new Error('invalid_smtp_configuration');
  const boundedRetries = Number.isInteger(maxRetries) ? Math.max(0, Math.min(maxRetries, 3)) : 2;
  return async (message) => {
    for (let attempt = 0; attempt <= boundedRetries; attempt += 1) {
      try {
        await sendOnce(message);
        return;
      } catch (error) {
        if (attempt >= boundedRetries || !retryableSmtpError(error)) throw error;
      }
    }
  };

  async function sendOnce(message: SmtpMessage): Promise<void> {
    const socket: Socket = config.secure
      ? tls.connect({ host: config.host, port: config.port, servername: config.host })
      : net.createConnection({ host: config.host, port: config.port });
    try {
      const greeting = await readResponse(socket, timeoutMs);
      if (greeting.code !== 220) throw new Error(`smtp_rejected_${greeting.code}`);
      await command(socket, `EHLO localhost`, timeoutMs, [250]);
      if (config.user) {
        await command(socket, 'AUTH LOGIN', timeoutMs, [334]);
        await command(socket, Buffer.from(config.user).toString('base64'), timeoutMs, [334]);
        await command(socket, Buffer.from(config.password || '').toString('base64'), timeoutMs, [235]);
      }
      await command(socket, `MAIL FROM:<${header(config.from)}>`, timeoutMs, [250]);
      await command(socket, `RCPT TO:<${header(message.to)}>`, timeoutMs, [250, 251]);
      socket.write(`DATA\r\n`);
      await readResponse(socket, timeoutMs).then((result) => { if (result.code !== 354) throw new Error(`smtp_rejected_${result.code}`); });
      const content = body(message, config.from).replace(/^\./gmu, '..');
      socket.write(`${content}.\r\n`);
      await readResponse(socket, timeoutMs).then((result) => { if (result.code !== 250) throw new Error(`smtp_rejected_${result.code}`); });
      await command(socket, 'QUIT', timeoutMs, [221, 250]);
    } finally {
      socket.destroy();
    }
  }
}
