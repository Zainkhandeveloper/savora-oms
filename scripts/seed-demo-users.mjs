/**
 * Creates demo auth users + assigns roles (Pakistani names).
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in env.
 *
 * Usage: npm run seed:users
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_PASSWORD = 'Demo1234!';

const users = [
  {
    email: 'superadmin@demo.com',
    first_name: 'Hassan',
    last_name: 'Raza',
    role: 'superadmin',
    phone: '+92 300 1000001',
  },
  {
    email: 'admin@demo.com',
    first_name: 'Ayesha',
    last_name: 'Khan',
    role: 'admin',
    phone: '+92 300 1000002',
  },
  {
    email: 'manager@demo.com',
    first_name: 'Usman',
    last_name: 'Ahmad',
    role: 'manager',
    phone: '+92 300 1000003',
  },
  {
    email: 'waiter@demo.com',
    first_name: 'Ali',
    last_name: 'Khan',
    role: 'waiter',
    phone: '+92 300 1000004',
  },
  {
    email: 'kitchen@demo.com',
    first_name: 'Hamza',
    last_name: 'Malik',
    role: 'kitchen',
    phone: '+92 300 1000005',
  },
  {
    email: 'customer@demo.com',
    first_name: 'Muhammad',
    last_name: 'Ahmed',
    role: 'customer',
    phone: '+92 300 1000006',
    wallet: 500000,
  },
];

for (const u of users) {
  const { data: listed } = await supabase.auth.admin.listUsers({ perPage: 200 });
  const existing = listed?.users?.find((x) => x.email === u.email);
  let userId = existing?.id;

  if (!userId) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: u.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: {
        first_name: u.first_name,
        last_name: u.last_name,
        phone: u.phone,
        role: u.role,
      },
    });
    if (error) {
      console.error('Create failed', u.email, error.message);
      continue;
    }
    userId = data.user.id;
    console.log('Created', u.email);
  } else {
    console.log('Exists', u.email);
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      role: u.role,
      first_name: u.first_name,
      last_name: u.last_name,
      phone: u.phone,
      wallet_balance: u.wallet ?? 0,
    })
    .eq('id', userId);

  if (profileError) console.error('Profile update failed', u.email, profileError.message);
  else console.log('Role set', u.email, '->', u.role, `(${u.first_name} ${u.last_name})`);
}

console.log('\nAll demo passwords:', DEMO_PASSWORD);
