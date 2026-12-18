import { redirect } from 'next/navigation';

/** Legacy portal login — all roles use /login */
export default async function KitchenLoginRedirect({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const params = await searchParams;
  const qs = params.redirect ? `?redirect=${encodeURIComponent(params.redirect)}` : '';
  redirect(`/login${qs}`);
}
