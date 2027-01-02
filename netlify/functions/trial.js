const { generateSignedLicenseKey, jsonResponse } = require('./_license-util');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, { ok: true });
  if (event.httpMethod !== 'POST') return jsonResponse(405, { ok: false, error: 'Method not allowed' });

  try {
    const body = JSON.parse(event.body || '{}');
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return jsonResponse(400, { ok: false, error: 'Masukkan alamat email yang valid untuk mendapatkan kode Trial.' });
    }

    const issued = generateSignedLicenseKey({ email, plan: 'TRIAL', days: 7 });
    return jsonResponse(200, {
      ok: true,
      ...issued,
    });
  } catch (err) {
    return jsonResponse(500, { ok: false, error: err.message || 'Gagal membuat kode Trial.' });
  }
};
