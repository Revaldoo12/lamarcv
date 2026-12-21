import crypto from 'node:crypto';

/**
 * Production Midtrans Webhook Handler (Vercel Serverless / Node 20+)
 * Endpoint: POST /api/midtrans-webhook
 *
 * 1. Verifies Midtrans SHA-512 signature using crypto.timingSafeEqual.
 * 2. Updates public.user_subscriptions in Supabase via Service Role key.
 * 3. Sends an official HTML invoice receipt via Resend API when RESEND_API_KEY is configured.
 */
export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
  receivedSignature: string;
}): boolean {
  const payload = `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`;
  const expected = crypto.createHash('sha512').update(payload).digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(params.receivedSignature || '', 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function activateSupabaseSubscription(params: {
  userId: string;
  plan: 'pass-14d' | 'pro-monthly';
  orderId: string;
}): Promise<boolean> {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey || !params.userId || params.userId === 'guest') {
    return false;
  }

  const days = params.plan === 'pass-14d' ? 14 : 30;
  const validUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  const res = await fetch(`${supabaseUrl}/rest/v1/user_subscriptions`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      user_id: params.userId,
      plan: params.plan,
      valid_until: validUntil,
      last_order_id: params.orderId,
      updated_at: new Date().toISOString(),
    }),
  });
  return res.ok;
}

async function sendInvoiceEmail(params: {
  to: string;
  orderId: string;
  planLabel: string;
  amount: string;
}): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.INVOICE_FROM_EMAIL || 'LamarCV <invoice@lamarcv.id>';
  if (!resendKey || !params.to) return false;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [params.to],
      subject: `Bukti Pembayaran LamarCV #${params.orderId} (LUNAS)`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#18181B;">
          <h2 style="color:#0F5132;">Pembayaran LamarCV Berhasil</h2>
          <p>Terima kasih telah menggunakan LamarCV. Paket kamu sudah aktif.</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0;">
            <tr><td style="padding:6px 0;color:#52525B;">No. Invoice</td><td style="text-align:right;font-weight:bold;">${params.orderId}</td></tr>
            <tr><td style="padding:6px 0;color:#52525B;">Paket</td><td style="text-align:right;font-weight:bold;">${params.planLabel}</td></tr>
            <tr><td style="padding:6px 0;color:#52525B;">Total</td><td style="text-align:right;font-weight:bold;">Rp${Number(params.amount).toLocaleString('id-ID')}</td></tr>
            <tr><td style="padding:6px 0;color:#52525B;">Status</td><td style="text-align:right;color:#0F5132;font-weight:bold;">LUNAS</td></tr>
          </table>
          <p style="font-size:12px;color:#52525B;">Silakan kembali ke editor LamarCV untuk mengunduh PDF bebas watermark.</p>
        </div>
      `,
    }),
  });
  return res.ok;
}

export default async function handler(
  req: {
    method?: string;
    body?: {
      order_id?: string;
      status_code?: string;
      gross_amount?: string;
      signature_key?: string;
      transaction_status?: string;
      fraud_status?: string;
      custom_field1?: string; // userId
      custom_field2?: string; // customer email
    };
  },
  res: { status: (code: number) => { json: (body: unknown) => void } }
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    return res.status(503).json({ error: 'MIDTRANS_SERVER_KEY missing' });
  }

  const body = req.body || {};
  const orderId = String(body.order_id || '');
  const valid = verifyMidtransSignature({
    orderId,
    statusCode: String(body.status_code || ''),
    grossAmount: String(body.gross_amount || ''),
    serverKey,
    receivedSignature: String(body.signature_key || ''),
  });

  if (!valid) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  const isPaid =
    body.transaction_status === 'settlement' ||
    (body.transaction_status === 'capture' && body.fraud_status === 'accept');

  let dbUpdated = false;
  let emailSent = false;

  if (isPaid) {
    const plan: 'pass-14d' | 'pro-monthly' = orderId.includes('-PRO-') ? 'pro-monthly' : 'pass-14d';
    const userId = String(body.custom_field1 || '');
    const customerEmail = String(body.custom_field2 || '');

    dbUpdated = await activateSupabaseSubscription({ userId, plan, orderId });
    emailSent = await sendInvoiceEmail({
      to: customerEmail,
      orderId,
      planLabel: plan === 'pass-14d' ? 'Paket Lamar 14 Hari' : 'LamarCV Pro Bulanan',
      amount: String(body.gross_amount || '0'),
    });
  }

  return res.status(200).json({
    received: true,
    verified: true,
    paid: isPaid,
    dbUpdated,
    emailSent,
  });
}
