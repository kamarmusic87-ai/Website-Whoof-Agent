const { jsonResponse } = require('./_license-util');

function inferPlanAndDays(planText) {
  const txt = String(planText || '').toLowerCase();
  let plan = 'PRO';
  let days = 30;
  let amount = 149000;

  if (txt.includes('starter')) {
    plan = 'STARTER';
    days = 30;
    amount = 79000;
  } else if (txt.includes('agency') || txt.includes('bisnis')) {
    plan = 'AGENCY';
    const isYearly = txt.includes('tahun') || txt.includes('1.290');
    days = isYearly ? 365 : 30;
    amount = isYearly ? 1290000 : 299000;
  } else if (txt.includes('vip') || txt.includes('lifetime')) {
    plan = 'VIP';
    days = 0;
    amount = 1990000;
  } else if (txt.includes('pro')) {
    plan = 'PRO';
    const is3Mo = txt.includes('3 bulan') || txt.includes('399');
    days = is3Mo ? 90 : 30;
    amount = is3Mo ? 399000 : 149000;
  }

  return { plan, days, amount };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, { ok: true });
  if (event.httpMethod !== 'POST') return jsonResponse(405, { ok: false, error: 'Method not allowed' });

  try {
    const body = JSON.parse(event.body || '{}');
    const orderId = String(body.orderId || `INV-WF-${Date.now().toString().slice(-6)}`);
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || 'Pelanggan Whoof Agent').trim();
    const wa = String(body.wa || '').trim();
    const planText = String(body.plan || '').trim();

    if (!email || !email.includes('@')) {
      return jsonResponse(400, { ok: false, error: 'Email wajib diisi dengan benar.' });
    }

    const { plan, days, amount } = inferPlanAndDays(planText);
    const midtransKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();

    // If Midtrans Server Key is not configured yet, fall back gracefully to manual Transfer BCA + Netlify Forms
    if (!midtransKey) {
      return jsonResponse(200, {
        ok: true,
        mode: 'manual',
        orderId,
        plan,
        days,
        amount,
      });
    }

    const isProd = process.env.MIDTRANS_IS_PRODUCTION === 'true';
    const snapEndpoint = isProd
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
    const authHeader = 'Basic ' + Buffer.from(`${midtransKey}:`).toString('base64');

    const snapResp = await fetch(snapEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: amount,
        },
        customer_details: {
          first_name: name,
          email,
          phone: wa,
        },
        item_details: [
          {
            id: `WHOOF-${plan}`,
            price: amount,
            quantity: 1,
            name: `Lisensi Whoof Agent ${plan}${days > 0 ? ` (${days} Hari)` : ' (Lifetime)'}`.slice(0, 50),
          },
        ],
        custom_field1: email,
        custom_field2: plan,
        custom_field3: String(days),
      }),
    });

    const snapData = await snapResp.json();
    if (!snapResp.ok || !snapData.redirect_url) {
      return jsonResponse(502, {
        ok: false,
        error: snapData?.error_messages?.join(', ') || 'Gagal membuat link pembayaran Midtrans.',
      });
    }

    return jsonResponse(200, {
      ok: true,
      mode: 'midtrans',
      orderId,
      plan,
      days,
      amount,
      snapToken: snapData.token,
      redirectUrl: snapData.redirect_url,
    });
  } catch (err) {
    return jsonResponse(500, { ok: false, error: err.message || 'Gagal memproses pembayaran.' });
  }
};
