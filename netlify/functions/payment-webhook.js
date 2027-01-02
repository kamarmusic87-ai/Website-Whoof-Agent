const crypto = require('crypto');
const { generateSignedLicenseKey, jsonResponse } = require('./_license-util');

async function sendLicenseViaEmailJs({ email, name, orderId, plan, licenseKey, expiresAt }) {
  const serviceId = process.env.EMAILJS_SERVICE_ID || 'service_sta3skp';
  const templateId = process.env.EMAILJS_LICENSE_TEMPLATE_ID || process.env.EMAILJS_TEMPLATE_ID || 'template_teikkr9';
  const publicKey = process.env.EMAILJS_PUBLIC_KEY || 'oxoaj-EF4slPqKh5o';
  const privateKey = process.env.EMAILJS_PRIVATE_KEY || '';
  if (!serviceId || !templateId || !publicKey) return false;

  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        accessToken: privateKey || undefined,
        template_params: {
          order_id: orderId,
          plan,
          buyer_name: name || email,
          buyer_email: email,
          license_key: licenseKey,
          expires_at: expiresAt ? new Date(expiresAt).toLocaleDateString('id-ID') : 'Selamanya (Lifetime)',
          payment_method: 'Pembayaran Otomatis (Lunas)',
          proof_name: `LISENSI AKTIF: ${licenseKey}`,
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, { ok: true });
  if (event.httpMethod !== 'POST') return jsonResponse(405, { ok: false, error: 'Method not allowed' });

  try {
    const body = JSON.parse(event.body || '{}');
    const midtransKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
    const orderId = String(body.order_id || '');
    const statusCode = String(body.status_code || '');
    const grossAmount = String(body.gross_amount || '');
    const signatureKey = String(body.signature_key || '');

    if (midtransKey && signatureKey) {
      const expected = crypto
        .createHash('sha512')
        .update(`${orderId}${statusCode}${grossAmount}${midtransKey}`)
        .digest('hex');
      if (signatureKey !== expected) {
        return jsonResponse(403, { ok: false, error: 'Invalid Midtrans signature' });
      }
    }

    const txStatus = String(body.transaction_status || '').toLowerCase();
    const fraudStatus = String(body.fraud_status || 'accept').toLowerCase();
    const isPaid = txStatus === 'settlement' || (txStatus === 'capture' && fraudStatus === 'accept');

    if (!isPaid) {
      return jsonResponse(200, { ok: true, ignored: true, transaction_status: txStatus });
    }

    const email = String(body.custom_field1 || body.email || '').trim().toLowerCase();
    const plan = String(body.custom_field2 || body.plan || 'PRO').trim().toUpperCase();
    const days = Number(body.custom_field3 ?? body.days ?? 30);

    if (!email || !email.includes('@')) {
      return jsonResponse(400, { ok: false, error: 'Email pembeli tidak ditemukan pada payload webhook.' });
    }

    const issued = generateSignedLicenseKey({ email, plan, days });
    const emailSent = await sendLicenseViaEmailJs({
      email: issued.email,
      name: body.name || email,
      orderId,
      plan: issued.plan,
      licenseKey: issued.licenseKey,
      expiresAt: issued.expiresAt,
    });

    console.log(`🔑 Webhook Lunas (${orderId}) → ${issued.email} [${issued.plan}] = ${issued.licenseKey}`);
    return jsonResponse(200, {
      ok: true,
      orderId,
      emailSent,
      ...issued,
    });
  } catch (err) {
    return jsonResponse(500, { ok: false, error: err.message || 'Webhook error' });
  }
};
