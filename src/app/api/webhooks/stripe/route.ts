import { NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ received: true });

  const sig = request.headers.get('stripe-signature');
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) return NextResponse.json({ error: 'Misconfigured' }, { status: 400 });

  const raw = await request.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Invalid signature' },
      { status: 400 },
    );
  }

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    const supabase = createAdminClient();
    await supabase
      .from('orders')
      .update({ payment_status: 'paid' })
      .eq('stripe_payment_intent_id', intent.id);
  }

  return NextResponse.json({ received: true });
}
