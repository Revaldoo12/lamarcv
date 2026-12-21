/**
 * Production Serverless Endpoint: POST /api/create-transaction
 * Creates a Midtrans Snap / QRIS transaction on the server so prices cannot be tampered with.
 */
const PLAN_PRICES: Record<'pass-14d' | 'pro-monthly', { amount: number; name: string }> = {
  'pass-14d': { amount: 19000, name: 'LamarCV Paket Lamar 14 Hari' },
  'pro-monthly': { amount: 29000, name: 'LamarCV Pro Bulanan' },
};

export default async function handler(
  req: {
    method?: string;
    body?: { plan?: unknown; userId?: unknown; email?: unknown };
  },
  res: { status: (code: number) => { json: (body: unknown) => void } }
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    return res.status(503).json({ error: 'Midtrans server key belum dikonfigurasi.' });
  }

  const plan = req.body?.plan === 'pro-monthly' ? 'pro-monthly' : req.body?.plan === 'pass-14d' ? 'pass-14d' : null;
  const userId = typeof req.body?.userId === 'string' ? req.body.userId.slice(0, 64) : 'guest';
  const email = typeof req.body?.email === 'string' ? req.body.email.slice(0, 120) : undefined;

  if (!plan) {
    return res.status(400).json({ error: 'Paket tidak valid.' });
  }

  const selected = PLAN_PRICES[plan];
  const orderId = `LMR-${plan === 'pass-14d' ? '14D' : 'PRO'}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === 'true';
  const endpoint = isProd
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

  const authHeader = Buffer.from(`${serverKey}:`).toString('base64');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: orderId,
        gross_amount: selected.amount,
      },
      item_details: [
        {
          id: plan,
          price: selected.amount,
          quantity: 1,
          name: selected.name,
        },
      ],
      customer_details: {
        first_name: userId,
        email,
      },
      custom_field1: userId,
      custom_field2: email || '',
      enabled_payments: ['gopay', 'qris', 'shopeepay', 'bca_va', 'bni_va', 'bri_va'],
    }),
  });

  if (!response.ok) {
    return res.status(502).json({ error: 'Gagal membuat transaksi pembayaran.' });
  }

  const data = (await response.json()) as { token?: string; redirect_url?: string };
  return res.status(200).json({
    orderId,
    token: data.token,
    redirectUrl: data.redirect_url,
  });
}
