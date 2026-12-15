// Standalone Apps Script project. Set AJA_EMAIL_TOKEN in Script properties.
const ALERT_CHANNELS = ['Ligação', 'Mensagem', 'WhatsApp', 'Instagram', 'Facebook', 'Site', 'Aplicativo'];

function doPost(e) {
  try {
    const raw = e?.postData?.contents || '';
    if (!raw || raw.length > 1500) return emailResult_(false, 'invalid');
    const data = JSON.parse(raw);
    const props = PropertiesService.getScriptProperties();
    const token = props.getProperty('AJA_EMAIL_TOKEN');
    if (!token || token.length < 32 || token !== data.token) return emailResult_(false, 'auth');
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
      const subject = test ? 'AjaModular — teste de aviso' : 'AjaModular — novo atendimento';
      const body = test ? 'Este é um teste dos avisos por e-mail do AjaModular.' :
        'Novo atendimento atribuído às ' + time + '. Canal: ' + data.channel + '.';
      MailApp.sendEmail(email, subject, body);
      usage.ids.push(data.requestId);
      if (test) usage.tests++;
      props.setProperty('AJA_EMAIL_USAGE', JSON.stringify(usage));
      return emailResult_(true);
    } finally { lock.releaseLock(); }
  } catch { return emailResult_(false, 'service'); }
}

function emailResult_(ok, code) {
  return ContentService.createTextOutput(JSON.stringify({ok, code}))
    .setMimeType(ContentService.MimeType.JSON);
}
