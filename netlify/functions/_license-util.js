const crypto = require('crypto');

const LICENSE_SIGNING_SECRET = process.env.WHOOF_LICENSE_SECRET || 'WHOOF_AGENT_PRO_SECRET_2026_KMR87';

const PLAN_LIMITS = {
  TRIAL:   { maxAgents: 2,    kasirku: true, kalender: true, gcalSync: true,  radarLeads: true,  label: 'Trial' },
  STARTER: { maxAgents: 3,    kasirku: true, kalender: true, gcalSync: false, radarLeads: false, label: 'Starter' },
  PRO:     { maxAgents: 10,   kasirku: true, kalender: true, gcalSync: true,  radarLeads: true,  label: 'Pro' },
  AGENCY:  { maxAgents: null, kasirku: true, kalender: true, gcalSync: true,  radarLeads: true,  label: 'Agency' },
  VIP:     { maxAgents: null, kasirku: true, kalender: true, gcalSync: true,  radarLeads: true,  label: 'VIP' },
};

function generateSignedLicenseKey({ email, plan = 'PRO', days = 30 }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPlan = String(plan || 'PRO').trim().toUpperCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Alamat email tidak valid.');
  }
  if (!PLAN_LIMITS[cleanPlan]) {
    throw new Error('Paket lisensi tidak dikenali.');
  }
  const numDays = Number(days || 0);
  const expSec = numDays > 0 ? Math.floor(Date.now() / 1000) + Math.round(numDays * 86400) : 0;
  const expB36 = expSec.toString(36).toUpperCase();
  const sig = crypto
    .createHmac('sha256', LICENSE_SIGNING_SECRET)
    .update(`${cleanEmail}|${cleanPlan}|${expB36}`)
    .digest('hex')
    .slice(0, 10)
    .toUpperCase();

  return {
    email: cleanEmail,
    plan: cleanPlan,
    expiresAt: expSec === 0 ? null : expSec * 1000,
    licenseKey: `WHOOF-${cleanPlan}-${expB36}-${sig}`,
    limits: PLAN_LIMITS[cleanPlan],
  };
}

function verifySignedLicenseKey(rawKey, rawEmail) {
  const key = String(rawKey || '').trim().toUpperCase();
  const email = String(rawEmail || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { valid: false, reason: 'Email tidak valid.' };
  }
  const parts = key.split('-');
  if (parts.length !== 4 || parts[0] !== 'WHOOF') {
    return { valid: false, reason: 'Format Kode Lisensi tidak valid.' };
  }
  const [, plan, expB36, sig] = parts;
  if (!PLAN_LIMITS[plan]) {
    return { valid: false, reason: 'Paket lisensi tidak dikenali.' };
  }
  const expSec = parseInt(expB36, 36);
  if (Number.isNaN(expSec) || expSec < 0) {
    return { valid: false, reason: 'Tanggal kedaluwarsa lisensi tidak valid.' };
  }
  const expectedSig = crypto
    .createHmac('sha256', LICENSE_SIGNING_SECRET)
    .update(`${email}|${plan}|${expB36}`)
    .digest('hex')
    .slice(0, 10)
    .toUpperCase();

  if (sig !== expectedSig) {
    return { valid: false, reason: 'Kode Lisensi tidak cocok dengan Email ini.' };
  }

  const expiresAt = expSec === 0 ? null : expSec * 1000;
  if (expiresAt && Date.now() > expiresAt) {
    return {
      valid: false,
      expired: true,
      plan,
      expiresAt,
      limits: PLAN_LIMITS[plan],
      reason: `Masa aktif paket ${plan} sudah berakhir pada ${new Date(expiresAt).toLocaleDateString('id-ID')}.`,
    };
  }

  return {
    valid: true,
    expired: false,
    email,
    plan,
    expiresAt,
    licenseKey: key,
    limits: PLAN_LIMITS[plan],
  };
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(body),
  };
}

module.exports = {
  LICENSE_SIGNING_SECRET,
  PLAN_LIMITS,
  generateSignedLicenseKey,
  verifySignedLicenseKey,
  jsonResponse,
};
