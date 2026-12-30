'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import Link from 'next/link';
import api from '@/lib/api';
import { formatPrice, messageFrom } from '@/lib/shop';
import { cartTotal, useCart } from '@/store/cart';
import { useSession } from '@/store/useAuthStore';

interface RazorpayResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
}

declare global {
    interface Window {
        Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
    }
}

const FIELDS = [
    { key: 'name', label: 'Full name', autoComplete: 'name' },
    { key: 'phone', label: 'Mobile number', autoComplete: 'tel', inputMode: 'tel' },
    { key: 'addressLine', label: 'Address', autoComplete: 'street-address' },
    { key: 'city', label: 'City', autoComplete: 'address-level2' },
    { key: 'state', label: 'State', autoComplete: 'address-level1' },
    { key: 'pincode', label: 'PIN code', autoComplete: 'postal-code', inputMode: 'numeric' },
] as const;

type Address = Record<(typeof FIELDS)[number]['key'], string>;

export default function Checkout() {
    const router = useRouter();
    const { ready, user, signedIn } = useSession();
    const { items, refresh } = useCart();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [address, setAddress] = useState<Address>({
        name: '', phone: '', addressLine: '', city: '', state: '', pincode: ''
    });

    useEffect(() => {
        if (ready && !signedIn) router.push('/deck-login?next=/checkout');
    }, [ready, signedIn, router]);

    const handlePayment = async (event: React.FormEvent) => {
        event.preventDefault();
        setError('');

        const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!key || !window.Razorpay) {
            setError(key
                ? 'The payment window is still loading. Wait a moment and try again.'
                : 'Payments are not set up yet: NEXT_PUBLIC_RAZORPAY_KEY_ID is missing.');
            return;
        }

        setLoading(true);
        try {
            const { data } = await api.post('/orders/create', { address });

            new window.Razorpay({
                key,
                amount: data.amount,
                currency: 'INR',
                name: 'Deck',
                description: `Order ${data.order.id}`,
                order_id: data.razorpayOrderId,
                handler: async (response: RazorpayResponse) => {
                    try {
                        await api.post('/orders/verify-payment', {
                            orderId: data.order.id,
                            razorpayPaymentId: response.razorpay_payment_id,
                            razorpayOrderId: response.razorpay_order_id,
                            razorpaySignature: response.razorpay_signature
                        });
                        await refresh().catch(() => {});
                        router.push('/profile');
                    } catch (e) {
                        setError(`${messageFrom(e, 'We could not confirm your payment.')} Your payment ID is ${response.razorpay_payment_id}.`);
                    }
                },
                prefill: { name: address.name, email: user?.email, contact: address.phone },
                theme: { color: '#0A2463' }
            }).open();
        } catch (e) {
            setError(messageFrom(e, 'We could not start your order. Try again.'));
        } finally {
            setLoading(false);
        }
    };

    if (!items) return <div role="status" className="wrap py-16 text-slate">Loading your order…</div>;
    if (items.length === 0) {
        return (
            <div className="wrap py-16">
                <h1 className="title">There’s nothing to check out</h1>
                <p className="mb-6 mt-2 text-slate">Your cart is empty.</p>
                <Link href="/" className="btn btn-main">See everything in the shop</Link>
            </div>
        );
    }

    return (
        <div className="wrap py-10">
            <Script src="https://checkout.razorpay.com/v1/checkout.js" />
            <h1 className="title mb-8">Check out</h1>
            <form onSubmit={handlePayment} className="grid gap-10 md:grid-cols-[1fr_20rem]">
                <fieldset className="grid h-fit gap-5 sm:grid-cols-2">
                    <legend className="mb-4 text-xl font-bold">Where should we send it?</legend>
                    {FIELDS.map((field) => (
                        <label key={field.key} className={`block ${field.key === 'addressLine' ? 'sm:col-span-2' : ''}`}>
                            <span className="label">{field.label}</span>
                            <input
                                required
                                maxLength={200}
                                autoComplete={field.autoComplete}
                                inputMode={'inputMode' in field ? field.inputMode : undefined}
                                value={address[field.key]}
                                onChange={(e) => setAddress((prev) => ({ ...prev, [field.key]: e.target.value }))}
                                className="field"
                            />
                        </label>
                    ))}
                </fieldset>

                <div className="h-fit rounded-lg bg-mist p-6 md:sticky md:top-28">
                    <ul className="space-y-2 border-b border-navy/15 pb-4">
                        {items.map((item) => (
                            <li key={item.id} className="flex justify-between gap-4">
                                <span>{item.variant.product.name}, {item.variant.size}{item.quantity > 1 && ` × ${item.quantity}`}</span>
                                <span className="tabular-nums">{formatPrice(Number(item.variant.price) * item.quantity)}</span>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-4 flex justify-between"><span>Delivery</span><span>Free</span></p>
                    <p className="mt-2 flex justify-between text-xl font-bold"><span>Total</span><span className="tabular-nums">{formatPrice(cartTotal(items))}</span></p>
                    {error && <p role="alert" className="notice mt-5">{error}</p>}
                    <button type="submit" disabled={loading} className="btn btn-main mt-6 w-full">
                        {loading ? 'Starting payment…' : `Pay ${formatPrice(cartTotal(items))}`}
                    </button>
                </div>
            </form>
        </div>
    );
}
