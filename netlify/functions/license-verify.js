const { verifySignedLicenseKey, jsonResponse } = require('./_license-util');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, { ok: true });
  if (event.httpMethod !== 'POST') return jsonResponse(405, { ok: false, error: 'Method not allowed' });

  try {
    const body = JSON.parse(event.body || '{}');
    const email = String(body.email || '').trim().toLowerCase();
    const licenseKey = String(body.licenseKey || '').trim().toUpperCase();
    const result = verifySignedLicenseKey(licenseKey, email);
    return jsonResponse(200, result);
  } catch (err) {
    return jsonResponse(400, { valid: false, reason: err.message || 'Payload tidak valid.' });
  }
};
