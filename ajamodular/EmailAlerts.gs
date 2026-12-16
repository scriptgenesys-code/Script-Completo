// Standalone Apps Script project. Set AJA_EMAIL_TOKEN in Script properties.
const ALERT_CHANNELS = ['Ligação', 'Mensagem', 'WhatsApp', 'Instagram', 'Facebook', 'Site', 'Aplicativo'];
const ALERT_SUBJECT = 'AjaModular — avisos de atendimento';

function doPost(e) {
  try {
    const raw = e?.postData?.contents || '';
    if (!raw || raw.length > 20000) return emailResult_(false, 'invalid');
    const data = JSON.parse(raw);
    const props = PropertiesService.getScriptProperties();
    const token = props.getProperty('AJA_EMAIL_TOKEN');
    if (!token || token !== data.token) return emailResult_(false, 'auth');
    const email = String(data.email || '').trim();
    const test = data.kind === 'test';
    const validEmail = /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
    const validId = test ? /^[a-f0-9-]{36}$/i : /^[a-f0-9]{64}$/;
    if (email.length > 254 || !validEmail.test(email) || !validId.test(data.requestId) ||
        (!test && (data.kind !== 'arrival' || !ALERT_CHANNELS.includes(data.channel)))) return emailResult_(false, 'invalid');

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) return emailResult_(false, 'busy');
    try {
      const now = new Date();
      const zone = 'America/Fortaleza';
      const day = Utilities.formatDate(now, zone, 'yyyy-MM-dd');
      const stored = JSON.parse(props.getProperty('AJA_EMAIL_USAGE') || '{}');
      const usage = stored.day === day ? stored : {day, ids:[], tests:0};
      if (usage.ids.includes(data.requestId)) return emailResult_(true);
      if (usage.ids.length >= 100 || (test && usage.tests >= 5) || MailApp.getRemainingDailyQuota() < 1) {
        return emailResult_(false, 'limit');
      }

      const time = Utilities.formatDate(now, zone, 'HH:mm');
      const message = test ? 'Este é um teste dos avisos por e-mail do AjaModular.' :
        'Novo atendimento atribuído às ' + time + '. Canal: ' + data.channel + '.';
      const body = message + alertContactLines_(data.contact);
      sendAlertInThread_(props, email, now, body);
      usage.ids.push(data.requestId);
      if (test) usage.tests++;
      props.setProperty('AJA_EMAIL_USAGE', JSON.stringify(usage));
      return emailResult_(true);
    } finally { lock.releaseLock(); }
  } catch (error) {
    const reason = String(error?.message || '');
    const code = /permission|scope|authoriz|access denied|insufficient/i.test(reason) ? 'gmail_permission' :
      /disabled|has not been used|not enabled/i.test(reason) ? 'gmail_disabled' : 'service';
    console.error('AjaModular email failure: ' + code + ' (' + (error?.name || 'Error') + ')');
    return emailResult_(false, code);
  }
}

function alertContactLines_(contact) {
  if (!contact || typeof contact !== 'object') return '';
  const name = typeof contact.name === 'string' ? contact.name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 140) : '';
  const number = typeof contact.number === 'string' && /^\+?\d{8,15}$/.test(contact.number) ? contact.number : '';
  return (name ? '\nNome: ' + name : '') + (number ? '\nTelefone: ' + number : '');
}

function sendAlertInThread_(props, email, now, body) {
  const recipientKey = Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email.toLowerCase(), Utilities.Charset.UTF_8)
  );
  const property = 'AJA_EMAIL_THREAD_' + recipientKey;
  const prior = JSON.parse(props.getProperty(property) || '{}');
  const windowMs = 7 * 24 * 60 * 60 * 1000;
  const reuse = prior.threadId && prior.count < 99 && +now - prior.lastSent < windowMs;
  const sender = gmailSender_();
  const headers = [
    'From: ' + sender,
    'To: ' + email,
    'Subject: =?UTF-8?B?' + Utilities.base64Encode(ALERT_SUBJECT, Utilities.Charset.UTF_8) + '?=',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64'
  ];
  const message = {};
  if (reuse) {
    let root;
    try {
      root = Gmail.Users.Messages.get('me', prior.rootId, {format:'metadata', metadataHeaders:['Message-ID']});
    } catch (error) {
      if (!/404|not found/i.test(String(error.message))) throw error;
    }
    const reference = root?.payload?.headers?.find(header => header.name.toLowerCase() === 'message-id')?.value;
    if (reference && /^<[^<>\s]+>$/.test(reference)) {
      message.threadId = prior.threadId;
      headers.push('In-Reply-To: ' + reference, 'References: ' + reference);
    }
  }
  const encodedBody = Utilities.base64Encode(body, Utilities.Charset.UTF_8).match(/.{1,76}/g).join('\r\n');
  message.raw = Utilities.base64EncodeWebSafe(headers.join('\r\n') + '\r\n\r\n' + encodedBody, Utilities.Charset.UTF_8);
  const sent = Gmail.Users.Messages.send(message, 'me');
  const continued = Boolean(message.threadId && sent.threadId === prior.threadId);
  props.setProperty(property, JSON.stringify({
    rootId:continued ? prior.rootId : sent.id,
    threadId:sent.threadId,
    count:continued ? prior.count + 1 : 1,
    lastSent:+now
  }));
}

function gmailSender_() {
  const address = Gmail.Users.getProfile('me').emailAddress;
  if (!address || /[\r\n]/.test(address)) throw new Error('Invalid Gmail profile.');
  return address;
}

function verificarServicoEmail() {
  ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, [
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.metadata',
    'https://www.googleapis.com/auth/script.send_mail'
  ]);
  const connected = Boolean(gmailSender_());
  const quota = MailApp.getRemainingDailyQuota();
  console.log('Permissão de envio Gmail: confirmada.');
  console.log('Gmail conectado: ' + connected + '. Cota de e-mail disponível: ' + (quota > 0) + '.');
}

function emailResult_(ok, code) {
  return ContentService.createTextOutput(JSON.stringify({ok, code}))
    .setMimeType(ContentService.MimeType.JSON);
}
