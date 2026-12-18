/**
 * Adds four restaurants, six menu items each, and one admin login per restaurant.
 * Safe to run again: restaurants, categories, and dishes are upserted.
 *
 * Usage: npm run seed:restaurants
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

const PASSWORD = 'Demo1234!';

const restaurants = [
  {
    id: 'a1111111-1111-4111-8111-111111111101',
    name: 'Lahore Darbar',
    slug: 'lahore-darbar',
    description: 'Mughlai plates from Mall Road: chargha, nihari, and slow-cooked pulao.',
    cuisine: 'Mughlai',
    phone: '+92 300 2000001',
    email: 'hello@lahoredarbar.pk',
    address: '18 Mall Road, Lahore',
    city: 'Lahore',
    image: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=800&h=600&fit=crop',
    admin: { email: 'lahore.admin@demo.com', first_name: 'Bilal', last_name: 'Qureshi', phone: '+92 300 2000001' },
    categories: [
      {
        id: 'c1111111-1111-4111-8111-111111111101',
        name: 'Starters',
        description: 'Grills and snacks to open the meal',
        sort_order: 1,
      },
      {
        id: 'c1111111-1111-4111-8111-111111111102',
        name: 'Mains',
        description: 'Nihari, pulao, and fish',
        sort_order: 2,
      },
      {
        id: 'c1111111-1111-4111-8111-111111111103',
        name: 'Desserts',
        description: 'Sweet endings',
        sort_order: 3,
      },
    ],
    items: [
      {
        id: 'd1111111-1111-4111-8111-111111111101',
        category: 'c1111111-1111-4111-8111-111111111101',
        name: 'Chicken Chargha',
        description: 'Whole chicken fried crisp and served with mint chutney',
        image: 'https://images.unsplash.com/photo-1599487488170-440de7369553?w=800&h=600&fit=crop',
        base_price: 145000,
        prep_time_minutes: 35,
        is_popular: true,
        tags: ['grill', 'chicken'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111102',
        category: 'c1111111-1111-4111-8111-111111111101',
        name: 'Lahori Fish',
        description: 'River fish coated in spiced gram flour and fried until golden',
        image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=800&h=600&fit=crop',
        base_price: 98000,
        prep_time_minutes: 25,
        is_popular: true,
        tags: ['fish', 'starter'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111103',
        category: 'c1111111-1111-4111-8111-111111111102',
        name: 'Beef Nihari',
        description: 'Overnight beef stew finished with ginger, chilli, and lemon',
        image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop',
        base_price: 120000,
        prep_time_minutes: 20,
        is_featured: true,
        tags: ['nihari', 'beef'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111104',
        category: 'c1111111-1111-4111-8111-111111111102',
        name: 'Mutton Pulao',
        description: 'Basmati rice cooked with mutton stock and whole spices',
        image: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=800&h=600&fit=crop',
        base_price: 110000,
        prep_time_minutes: 40,
        tags: ['rice', 'mutton'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111105',
        category: 'c1111111-1111-4111-8111-111111111102',
        name: 'Chicken Karahi',
        description: 'Lahori-style chicken karahi with tomatoes and green chillies',
        image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800&h=600&fit=crop',
        base_price: 135000,
        prep_time_minutes: 30,
        is_popular: true,
        tags: ['karahi', 'chicken'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111106',
        category: 'c1111111-1111-4111-8111-111111111103',
        name: 'Firni',
        description: 'Chilled ground-rice pudding set with cardamom and pistachios',
        image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=800&h=600&fit=crop',
        base_price: 28000,
        prep_time_minutes: 10,
        tags: ['dessert'],
      },
    ],
  },
  {
    id: 'a1111111-1111-4111-8111-111111111102',
    name: 'Karachi Grill',
    slug: 'karachi-grill',
    description: 'Charcoal BBQ from Clifton: boti, bihari, and reshmi kebabs.',
    cuisine: 'BBQ',
    phone: '+92 300 2000002',
    email: 'hello@karachigrill.pk',
    address: '42 Sea View, Clifton, Karachi',
    city: 'Karachi',
    image: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=800&h=600&fit=crop',
    admin: { email: 'karachi.admin@demo.com', first_name: 'Sara', last_name: 'Memon', phone: '+92 300 2000002' },
    categories: [
      {
        id: 'c1111111-1111-4111-8111-111111111201',
        name: 'Grill',
        description: 'Charcoal kebabs and tikka',
        sort_order: 1,
      },
      {
        id: 'c1111111-1111-4111-8111-111111111202',
        name: 'Mains',
        description: 'Sajji and larger plates',
        sort_order: 2,
      },
      {
        id: 'c1111111-1111-4111-8111-111111111203',
        name: 'Sides',
        description: 'Breads and drinks',
        sort_order: 3,
      },
    ],
    items: [
      {
        id: 'd1111111-1111-4111-8111-111111111201',
        category: 'c1111111-1111-4111-8111-111111111201',
        name: 'Malai Boti',
        description: 'Cream-marinated chicken cubes grilled over charcoal',
        image: 'https://images.unsplash.com/photo-1599487488170-440de7369553?w=800&h=600&fit=crop',
        base_price: 89000,
        prep_time_minutes: 22,
        is_popular: true,
        is_featured: true,
        tags: ['bbq', 'chicken'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111202',
        category: 'c1111111-1111-4111-8111-111111111201',
        name: 'Beef Bihari Boti',
        description: 'Thin beef strips in a smoky Bihari spice paste',
        image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=600&fit=crop',
        base_price: 105000,
        prep_time_minutes: 24,
        is_popular: true,
        tags: ['bbq', 'beef'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111203',
        category: 'c1111111-1111-4111-8111-111111111201',
        name: 'Reshmi Kebab',
        description: 'Soft chicken kebabs with cream, cheese, and white pepper',
        image: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=800&h=600&fit=crop',
        base_price: 92000,
        prep_time_minutes: 20,
        tags: ['kebab', 'chicken'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111204',
        category: 'c1111111-1111-4111-8111-111111111202',
        name: 'Chicken Sajji',
        description: 'Whole chicken roasted with salt and a little green chilli',
        image: 'https://images.unsplash.com/photo-1608039829572-78524f79c4c7?w=800&h=600&fit=crop',
        base_price: 160000,
        prep_time_minutes: 45,
        is_featured: true,
        tags: ['sajji', 'chicken'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111205',
        category: 'c1111111-1111-4111-8111-111111111203',
        name: 'Garlic Naan',
        description: 'Tandoor naan brushed with garlic butter',
        image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&h=600&fit=crop',
        base_price: 12000,
        prep_time_minutes: 8,
        tags: ['bread'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111206',
        category: 'c1111111-1111-4111-8111-111111111203',
        name: 'Rooh Afza Milk',
        description: 'Chilled milk with Rooh Afza, basil seeds, and ice',
        image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=800&h=600&fit=crop',
        base_price: 18000,
        prep_time_minutes: 5,
        tags: ['drink', 'cold'],
      },
    ],
  },
  {
    id: 'a1111111-1111-4111-8111-111111111103',
    name: 'Chapli House',
    slug: 'chapli-house',
    description: 'Peshawar namak mandi food: chapli kebab, kabuli pulao, and kahwa.',
    cuisine: 'Pashtun',
    phone: '+92 300 2000003',
    email: 'hello@chaplihouse.pk',
    address: '9 Namak Mandi, Peshawar',
    city: 'Peshawar',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=800&h=600&fit=crop',
    admin: { email: 'peshawar.admin@demo.com', first_name: 'Imran', last_name: 'Afridi', phone: '+92 300 2000003' },
    categories: [
      {
        id: 'c1111111-1111-4111-8111-111111111301',
        name: 'Kebabs',
        description: 'Chapli and shinwari grills',
        sort_order: 1,
      },
      {
        id: 'c1111111-1111-4111-8111-111111111302',
        name: 'Mains',
        description: 'Karahi, pulao, and rosh',
        sort_order: 2,
      },
      {
        id: 'c1111111-1111-4111-8111-111111111303',
        name: 'Tea',
        description: 'Green tea after the meal',
        sort_order: 3,
      },
    ],
    items: [
      {
        id: 'd1111111-1111-4111-8111-111111111301',
        category: 'c1111111-1111-4111-8111-111111111301',
        name: 'Chapli Kebab',
        description: 'Flat beef kebabs with tomato, coriander, and pomegranate seeds',
        image: 'https://images.unsplash.com/photo-1529042410759-befb1204b468?w=800&h=600&fit=crop',
        base_price: 75000,
        prep_time_minutes: 18,
        is_popular: true,
        is_featured: true,
        tags: ['kebab', 'beef'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111302',
        category: 'c1111111-1111-4111-8111-111111111301',
        name: 'Shinwari Tikka',
        description: 'Lamb tikka seasoned simply with salt and a little spice',
        image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=600&fit=crop',
        base_price: 140000,
        prep_time_minutes: 28,
        is_popular: true,
        tags: ['tikka', 'lamb'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111303',
        category: 'c1111111-1111-4111-8111-111111111302',
        name: 'Namak Mandi Karahi',
        description: 'Mutton karahi cooked in its own fat with coarse salt',
        image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop',
        base_price: 190000,
        prep_time_minutes: 40,
        tags: ['karahi', 'mutton'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111304',
        category: 'c1111111-1111-4111-8111-111111111302',
        name: 'Kabuli Pulao',
        description: 'Sweet-savoury rice with lamb, carrots, and raisins',
        image: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=800&h=600&fit=crop',
        base_price: 125000,
        prep_time_minutes: 35,
        is_featured: true,
        tags: ['rice', 'lamb'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111305',
        category: 'c1111111-1111-4111-8111-111111111302',
        name: 'Lamb Rosh',
        description: 'Slow lamb shank in a light Peshawari broth',
        image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&h=600&fit=crop',
        base_price: 155000,
        prep_time_minutes: 45,
        tags: ['lamb'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111306',
        category: 'c1111111-1111-4111-8111-111111111303',
        name: 'Kahwa',
        description: 'Green tea with cardamom, cinnamon, and saffron',
        image: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=800&h=600&fit=crop',
        base_price: 15000,
        prep_time_minutes: 6,
        tags: ['tea'],
      },
    ],
  },
  {
    id: 'a1111111-1111-4111-8111-111111111104',
    name: 'Multan Tawa',
    slug: 'multan-tawa',
    description: 'Multani breakfast and tawa cooking, plus sohan halwa to take home.',
    cuisine: 'Multani',
    phone: '+92 300 2000004',
    email: 'hello@multantawa.pk',
    address: '7 Hussain Agahi Bazaar, Multan',
    city: 'Multan',
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800&h=600&fit=crop',
    admin: { email: 'multan.admin@demo.com', first_name: 'Fatima', last_name: 'Bukhari', phone: '+92 300 2000004' },
    categories: [
      {
        id: 'c1111111-1111-4111-8111-111111111401',
        name: 'Breakfast',
        description: 'Halwa puri and lassi',
        sort_order: 1,
      },
      {
        id: 'c1111111-1111-4111-8111-111111111402',
        name: 'Tawa',
        description: 'Chops, chicken, and daal',
        sort_order: 2,
      },
      {
        id: 'c1111111-1111-4111-8111-111111111403',
        name: 'Sweets',
        description: 'Sohan halwa',
        sort_order: 3,
      },
    ],
    items: [
      {
        id: 'd1111111-1111-4111-8111-111111111401',
        category: 'c1111111-1111-4111-8111-111111111401',
        name: 'Halwa Puri',
        description: 'Soaked semolina halwa with puri, chana, and achar',
        image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=800&h=600&fit=crop',
        base_price: 35000,
        prep_time_minutes: 15,
        is_popular: true,
        tags: ['breakfast'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111402',
        category: 'c1111111-1111-4111-8111-111111111401',
        name: 'Sweet Lassi',
        description: 'Thick yogurt drink churned with sugar and a pinch of salt',
        image: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=800&h=600&fit=crop',
        base_price: 18000,
        prep_time_minutes: 5,
        tags: ['drink'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111403',
        category: 'c1111111-1111-4111-8111-111111111402',
        name: 'Mutton Chops',
        description: 'Tawa mutton chops with Multani spices',
        image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&h=600&fit=crop',
        base_price: 165000,
        prep_time_minutes: 30,
        is_popular: true,
        is_featured: true,
        tags: ['mutton', 'tawa'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111404',
        category: 'c1111111-1111-4111-8111-111111111402',
        name: 'Tawa Chicken',
        description: 'Boneless chicken tossed on a hot tawa with peppers',
        image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800&h=600&fit=crop',
        base_price: 115000,
        prep_time_minutes: 22,
        tags: ['chicken', 'tawa'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111405',
        category: 'c1111111-1111-4111-8111-111111111402',
        name: 'Daal Mash',
        description: 'White urad daal finished with desi ghee and ginger',
        image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&h=600&fit=crop',
        base_price: 42000,
        prep_time_minutes: 20,
        tags: ['daal'],
      },
      {
        id: 'd1111111-1111-4111-8111-111111111406',
        category: 'c1111111-1111-4111-8111-111111111403',
        name: 'Sohan Halwa',
        description: 'Dense cornflour halwa with nuts, cut into squares',
        image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800&h=600&fit=crop',
        base_price: 45000,
        prep_time_minutes: 5,
        is_featured: true,
        tags: ['sweet'],
      },
    ],
  },
];

async function findUserId(email) {
  let page = 1;
  while (page < 10) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const found = data.users.find((user) => user.email === email);
    if (found) return found.id;
    if (data.users.length < 200) return null;
    page += 1;
  }
  return null;
}

for (const restaurant of restaurants) {
  const { admin, categories, items, ...row } = restaurant;
  const { error: restaurantError } = await supabase.from('restaurants').upsert(
    {
      ...row,
      is_active: true,
      max_preparing_orders: 5,
    },
    { onConflict: 'id' },
  );
  if (restaurantError) {
    console.error('Restaurant failed', row.name, restaurantError.message);
    process.exit(1);
  }
  console.log('Restaurant', row.name);

  const { error: categoryError } = await supabase.from('categories').upsert(
    categories.map((category) => ({
      id: category.id,
      name: category.name,
      description: category.description,
      image: row.image,
      sort_order: category.sort_order,
      subcategories: [],
      restaurant_id: row.id,
    })),
    { onConflict: 'id' },
  );
  if (categoryError) {
    console.error('Categories failed', row.name, categoryError.message);
    process.exit(1);
  }

  const { error: itemError } = await supabase.from('menu_items').upsert(
    items.map((item) => ({
      id: item.id,
      category_id: item.category,
      name: item.name,
      description: item.description,
      image: item.image,
      base_price: item.base_price,
      sizes: [],
      addons: [],
      is_available: true,
      is_popular: Boolean(item.is_popular),
      is_featured: Boolean(item.is_featured),
      prep_time_minutes: item.prep_time_minutes,
      tags: item.tags,
      restaurant_id: row.id,
    })),
    { onConflict: 'id' },
  );
  if (itemError) {
    console.error('Menu failed', row.name, itemError.message);
    process.exit(1);
  }
  console.log('  dishes', items.length);

  let userId = await findUserId(admin.email);
  if (!userId) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: admin.email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: {
        first_name: admin.first_name,
        last_name: admin.last_name,
        phone: admin.phone,
        role: 'admin',
      },
    });
    if (error) {
      console.error('Admin failed', admin.email, error.message);
      process.exit(1);
    }
    userId = data.user.id;
    console.log('  created admin', admin.email);
  } else {
    console.log('  admin exists', admin.email);
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      role: 'admin',
      first_name: admin.first_name,
      last_name: admin.last_name,
      phone: admin.phone,
      restaurant_id: row.id,
    })
    .eq('id', userId);
  if (profileError) {
    console.error('Profile failed', admin.email, profileError.message);
    process.exit(1);
  }
}

console.log('\nPassword for every new restaurant admin:', PASSWORD);
