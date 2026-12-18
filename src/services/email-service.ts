import { Resend } from 'resend';
import { formatPrice, siteConfig } from '@/lib/config';
import type { Order, SessionUser } from '@/types';

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

const from = `${siteConfig.name} <${siteConfig.email}>`;

export async function sendAccountConfirmationEmail(
  email: string,
  firstName: string,
  confirmUrl: string,
) {
  const resend = getResend();
  if (!resend || !confirmUrl) return false;
  const fromAddress = process.env.RESEND_FROM_EMAIL || from;
  await resend.emails.send({
    from: fromAddress,
    to: email,
    subject: `Confirm your ${siteConfig.name} account`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #6366f1;">Confirm your email</h1>
        <p>Hi ${firstName}, thanks for creating a ${siteConfig.name} account.</p>
        <p>Confirm this email address to finish signing up. The link expires after a short time.</p>
        <a href="${confirmUrl}"
           style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">
          Confirm email
        </a>
        <p style="color: #64748b; font-size: 13px;">If you did not create this account, you can ignore this message.</p>
      </div>
    `,
  });
  return true;
}

export async function sendWelcomeEmail(user: SessionUser) {
  const resend = getResend();
  if (!resend) return;
  await resend.emails.send({
    from,
    to: user.email,
    subject: `Welcome to ${siteConfig.name}!`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #6366f1;">Welcome, ${user.firstName}!</h1>
        <p>Thank you for joining ${siteConfig.name}. We're excited to serve you delicious food.</p>
        <p>Start exploring our menu and place your first order today.</p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/menu" 
           style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">
          Browse Menu
        </a>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const resend = getResend();
  if (!resend) return;
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/reset-password?token=${token}`;
  await resend.emails.send({
    from,
    to: email,
    subject: 'Reset Your Password',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Password Reset</h1>
        <p>Click the link below to reset your password. This link expires in 1 hour.</p>
        <a href="${resetUrl}" style="color: #6366f1;">Reset Password</a>
      </div>
    `,
  });
}

export async function sendOrderConfirmation(order: Order) {
  const resend = getResend();
  if (!resend) return;
  const itemsList = order.items
    .map((i) => `<li>${i.quantity}x ${i.name} — ${formatPrice(i.subtotal)}</li>`)
    .join('');

  await resend.emails.send({
    from,
    to: order.customerEmail,
    subject: `Order Confirmed — ${order.orderNumber}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #6366f1;">Order Confirmed!</h1>
        <p>Hi ${order.customerName}, your order <strong>${order.orderNumber}</strong> has been received.</p>
        <p><strong>Type:</strong> ${order.type} | <strong>Total:</strong> ${formatPrice(order.total)}</p>
        <ul>${itemsList}</ul>
        <p>Track your order in real-time on our website.</p>
      </div>
    `,
  });
}

export async function sendPaymentConfirmation(order: Order) {
  const resend = getResend();
  if (!resend) return;
  await resend.emails.send({
    from,
    to: order.customerEmail,
    subject: `Payment Received — ${order.orderNumber}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Payment Confirmed</h1>
        <p>We've received your payment of <strong>${formatPrice(order.total)}</strong> for order ${order.orderNumber}.</p>
      </div>
    `,
  });
}

export async function sendOrderDelivered(order: Order) {
  const resend = getResend();
  if (!resend) return;
  await resend.emails.send({
    from,
    to: order.customerEmail,
    subject: `Order Delivered — ${order.orderNumber}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Enjoy Your Meal!</h1>
        <p>Your order ${order.orderNumber} has been delivered. We hope you enjoy it!</p>
        <p>We'd love to hear your feedback.</p>
      </div>
    `,
  });
}

export async function sendAdminAlert(subject: string, message: string) {
  const resend = getResend();
  if (!resend) return;
  await resend.emails.send({
    from,
    to: siteConfig.supportEmail,
    subject: `[Admin Alert] ${subject}`,
    html: `<div style="font-family: sans-serif;"><p>${message}</p></div>`,
  });
}

export async function sendLowStockAlert(ingredientName: string, quantity: number, unit: string) {
  await sendAdminAlert(
    `Low Stock: ${ingredientName}`,
    `${ingredientName} is running low. Current stock: ${quantity} ${unit}. Please reorder.`,
  );
}
