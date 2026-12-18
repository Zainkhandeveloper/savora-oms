import { NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
import { getRequestAuth } from '@/lib/api/auth';

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const body = await request.json();
    const amount = Number(body.amount);
    if (!amount || amount < 50) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }
    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json({ error: 'Stripe is not configured' }, { status: 503 });
    }
    const intent = await stripe.paymentIntents.create({
      amount,
      currency: 'pkr',
      automatic_payment_methods: { enabled: true },
      metadata: { userId: user?.id ?? 'guest' },
    });
    return NextResponse.json({
      clientSecret: intent.client_secret,
      paymentIntentId: intent.id,
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
