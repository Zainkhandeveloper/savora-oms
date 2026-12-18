'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/auth-context';
import { toast } from 'sonner';
import type { ProfileUser, Restaurant } from '@/types';
import { Plus } from 'lucide-react';
import { fetchJson, type Json } from '@/lib/errors';

const emptyForm = {
  name: '',
  cuisine: '',
  city: '',
  address: '',
  phone: '',
  email: '',
  description: '',
};

export default function AdminRestaurantsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [admins, setAdmins] = useState<ProfileUser[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [adminFor, setAdminFor] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: 'Demo1234!',
  });
  const [error, setError] = useState('');

  const load = () => {
    fetch('/api/restaurants')
      .then((r) => r.json())
      .then((data) => {
        setRestaurants(data.restaurants ?? []);
        setError(data.error && !(data.restaurants ?? []).length ? data.error : '');
      });
    fetchJson<Json>('/api/users')
      .then((data) => setAdmins((data.users ?? []).filter((person: ProfileUser) => person.role === 'admin')))
      .catch((err: Error) => toast.error(`Couldn’t load this list. ${err.message}`));
  };

  useEffect(() => {
    if (user && user.role !== 'superadmin') router.replace('/admin');
  }, [user, router]);

  useEffect(() => {
    if (user?.role === 'superadmin') load();
  }, [user]);

  const create = async () => {
    const res = await fetch('/api/restaurants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'Could not add the restaurant');
      return;
    }
    toast.success(`${data.restaurant.name} added`);
    setForm(emptyForm);
    load();
  };

  const createAdmin = async (restaurantId: string) => {
    const res = await fetch('/api/v1/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...adminForm,
        role: 'admin',
        restaurantId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'Could not create the admin');
      return;
    }
    toast.success('Restaurant admin created. They can sign in with that email.');
    setAdminFor(null);
    setAdminForm({ firstName: '', lastName: '', email: '', password: 'Demo1234!' });
    load();
  };

  const toggle = async (restaurant: Restaurant) => {
    const res = await fetch('/api/restaurants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: restaurant.id, isActive: !restaurant.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'Could not update the restaurant');
      return;
    }
    load();
  };

  if (!user || user.role !== 'superadmin') return null;

  return (
    <DashboardLayout role="superadmin">
      <PageHeader
        title="Restaurants"
        description="Add restaurants and give each one an admin. That admin runs the restaurant’s menu, staff, and orders."
      />
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      <div className="mb-8 grid gap-3 rounded-2xl border border-border/60 bg-card/60 p-4 md:grid-cols-2">
        <div>
          <Label htmlFor="f-restaurant-name">Restaurant name</Label>
          <Input id="f-restaurant-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="f-cuisine">Cuisine</Label>
          <Input id="f-cuisine" value={form.cuisine} onChange={(e) => setForm({ ...form, cuisine: e.target.value })} placeholder="Pakistani, Chinese..." />
        </div>
        <div>
          <Label htmlFor="f-city">City</Label>
          <Input id="f-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="f-phone">Phone</Label>
          <Input id="f-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="f-address">Address</Label>
          <Input id="f-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="f-short-description">Short description</Label>
          <Input id="f-short-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div>
          <Button onClick={create} className="bg-gradient-to-r from-violet-600 to-indigo-600">
            <Plus className="mr-2 h-4 w-4" /> Add restaurant
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {restaurants.map((restaurant) => {
          const owners = admins.filter((admin) => admin.restaurantId === restaurant.id);
          return (
            <div key={restaurant.id} className="rounded-2xl border border-border/60 bg-card/60 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">{restaurant.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {[restaurant.cuisine, restaurant.city, restaurant.address].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={restaurant.isActive ? 'default' : 'outline'}>
                    {restaurant.isActive ? 'Open' : 'Hidden'}
                  </Badge>
                  <Button variant="outline" size="sm" onClick={() => toggle(restaurant)}>
                    {restaurant.isActive ? 'Hide' : 'Show'}
                  </Button>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium">Admins</p>
                {owners.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No admin yet.</p>
                ) : (
                  <ul className="mt-1 text-sm">
                    {owners.map((admin) => (
                      <li key={admin.id}>
                        {admin.firstName} {admin.lastName} — {admin.email}
                      </li>
                    ))}
                  </ul>
                )}
                {adminFor === restaurant.id ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <Input placeholder="First name" value={adminForm.firstName} onChange={(e) => setAdminForm({ ...adminForm, firstName: e.target.value })} />
                    <Input placeholder="Last name" value={adminForm.lastName} onChange={(e) => setAdminForm({ ...adminForm, lastName: e.target.value })} />
                    <Input placeholder="Email" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} />
                    <Input placeholder="Password" value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} />
                    <Button onClick={() => createAdmin(restaurant.id)}>Create admin</Button>
                    <Button variant="ghost" onClick={() => setAdminFor(null)}>Cancel</Button>
                  </div>
                ) : (
                  <Button className="mt-3" variant="outline" size="sm" onClick={() => setAdminFor(restaurant.id)}>
                    Add admin
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
