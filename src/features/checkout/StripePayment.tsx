'use client';

import { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/config';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '');

function PaymentForm({ amount, onSuccess }: { amount: number; onSuccess: (piId: string) => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (!stripe || !elements) return;
    setLoading(true);
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });
    if (error) {
      toast.error(error.message ?? 'Payment failed');
      setLoading(false);
      return;
    }
    if (paymentIntent) onSuccess(paymentIntent.id);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <PaymentElement />
      <Button
        onClick={handlePay}
        disabled={!stripe || loading}
        className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
      >
        {loading ? 'Processing...' : `Pay ${formatPrice(amount)}`}
      </Button>
    </div>
  );
}

export function StripePayment({
  amount,
  metadata,
  onSuccess,
  onFallback,
}: {
  amount: number;
  metadata: Record<string, string>;
  onSuccess: (piId: string) => void;
  onFallback?: () => void;
}) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, currency: 'pkr', metadata }),
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? 'Payment init failed');
        setClientSecret(data.clientSecret);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Payment unavailable'));
  }, [amount, metadata]);

  if (error) {
    return (
      <div className="space-y-3 py-2 text-center text-sm text-muted-foreground">
        <p>The online card form is unavailable. You can still place the order and pay by card at the restaurant.</p>
        {onFallback && (
          <Button onClick={onFallback} className="w-full bg-gradient-to-r from-violet-600 to-indigo-600" size="lg">
            Place order — pay by card
          </Button>
        )}
      </div>
    );
  }

  if (!clientSecret) {
    return <div className="py-8 text-center text-muted-foreground">Loading payment...</div>;
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <PaymentForm amount={amount} onSuccess={onSuccess} />
    </Elements>
  );
}
