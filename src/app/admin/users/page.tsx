'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  assignableRolesFor,
  canManageTarget,
  canManageUsers,
  roleLabels,
  visibleRolesFor,
} from '@/lib/rbac/permissions';
import { toast } from 'sonner';
import type { ProfileUser, Restaurant, UserRole } from '@/types';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { PhoneField } from '@/components/shared/PhoneField';
import { parsePkPhone } from '@/lib/phone';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { fetchJson, type Json } from '@/lib/errors';

export default function AdminUsersPage() {
  const confirm = useConfirm();
  const router = useRouter();
  const { user: actor } = useAuth();
  const [users, setUsers] = useState<ProfileUser[]>([]);
  const [open, setOpen] = useState(false);
  const actorRole = actor?.role;
  const assignable = actorRole ? assignableRolesFor(actorRole) : [];
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const visibleRoles = actorRole ? visibleRolesFor(actorRole) : [];
  const [form, setForm] = useState({
    email: '',
    password: 'Demo1234!',
    firstName: '',
    lastName: '',
    role: 'waiter' as UserRole,
    phone: '',
    restaurantId: '',
  });

  useEffect(() => {
    if (actor && !canManageUsers(actor.role)) {
      router.replace('/admin');
    }
  }, [actor, router]);

  // The role in the form is always one this user may assign (derived, not synced by an effect).
  const formRole: UserRole = assignable.length && !assignable.includes(form.role) ? assignable[0] : form.role;

  const load = () =>
    fetchJson<Json>('/api/users')
      .then((d) => setUsers(d.users ?? []))
      .catch((err: Error) => toast.error(`Couldn’t load this list. ${err.message}`));

  useEffect(() => {
    if (actor && canManageUsers(actor.role)) {
      load();
      if (actor.role === 'superadmin') {
        fetchJson<Json>('/api/restaurants')
          .then((d) => setRestaurants(d.restaurants ?? []))
          .catch((err: Error) => toast.error(`Couldn’t load this list. ${err.message}`));
      }
    }
  }, [actor]);

  const updateRole = async (userId: string, role: UserRole) => {
    const res = await fetch('/api/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'The change was not saved. Please try again.');
      return;
    }
    toast.success('Role updated');
    load();
  };

  const createUser = async () => {
    let phone: string | undefined;
    if (form.phone.trim() && form.phone.trim() !== '+92') {
      const parsed = parsePkPhone(form.phone, true);
      if (!parsed.ok || !parsed.value) {
        toast.error(parsed.ok ? 'Enter a valid phone number' : parsed.message);
        return;
      }
      phone = parsed.value;
    }
    const res = await fetch('/api/v1/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, role: formRole, phone }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'The account was not created. Please try again.');
      return;
    }
    toast.success('User created');
    setOpen(false);
    load();
  };

  const remove = async (id: string, name: string) => {
    if (
      !(await confirm({
        title: `Delete ${name}?`,
        description: 'This person will lose access to the system immediately. This cannot be undone.',
        confirmLabel: 'Delete user',
      }))
    )
      return;
    const res = await fetch(`/api/users?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'The user was not deleted. Please try again.');
      return;
    }
    toast.success('User deleted');
    load();
  };

  if (!actor || !canManageUsers(actor.role)) {
    return null;
  }

  return (
    <DashboardLayout role="admin">
      <PageHeader
        title="User Management"
        description={
          actor.role === 'superadmin'
            ? 'See every account and filter by role. Other superadmins cannot be changed.'
            : 'Manage managers and staff. Admins and Superadmins are hidden and protected.'
        }
      >
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-violet-600 to-indigo-600">
              <Plus className="mr-2 h-4 w-4" /> Add user
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create user</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="f-first-name">First name</Label>
                  <Input id="f-first-name"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="f-last-name">Last name</Label>
                  <Input id="f-last-name"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="f-email">Email</Label>
                <Input id="f-email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-phone-optional">Phone (optional)</Label>
                <PhoneField id="f-phone-optional" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
              </div>
              <div>
                <Label htmlFor="f-password">Password</Label>
                <Input id="f-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              {actor.role === 'superadmin' && formRole !== 'customer' && (
                <div>
                  <Label htmlFor="f-user-restaurant">Restaurant</Label>
                  <Select
                    value={form.restaurantId}
                    onValueChange={(restaurantId) => setForm({ ...form, restaurantId })}
                  >
                    <SelectTrigger id="f-user-restaurant" className="w-full">
                      <SelectValue placeholder="Choose a restaurant" />
                    </SelectTrigger>
                    <SelectContent>
                      {restaurants.map((restaurant) => (
                        <SelectItem key={restaurant.id} value={restaurant.id}>
                          {restaurant.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label htmlFor="f-user-role">Role</Label>
                <Select
                  value={formRole}
                  onValueChange={(v) => setForm({ ...form, role: v as UserRole })}
                >
                  <SelectTrigger id="f-user-role" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {assignable.map((value) => (
                      <SelectItem key={value} value={value}>
                        {roleLabels[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={createUser}
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
              >
                Create
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Label htmlFor="role-filter" className="text-sm">
          Role
        </Label>
        <Select value={roleFilter} onValueChange={(value) => setRoleFilter(value as UserRole | 'all')}>
          <SelectTrigger id="role-filter" className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {visibleRoles.map((role) => (
              <SelectItem key={role} value={role}>
                {roleLabels[role]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="p-4">Name</th>
              <th scope="col" className="p-4">Email</th>
              <th scope="col" className="p-4">Role</th>
              {actor.role === 'superadmin' && <th scope="col" className="p-4">Restaurant</th>}
              <th scope="col" className="p-4" />
            </tr>
          </thead>
          <tbody>
            {users
              .filter((user) => roleFilter === 'all' || user.role === roleFilter)
              .map((user) => {
              const manageable = canManageTarget(actor.role, user.role);
              const isSelf = user.id === actor.id;
              return (
                <tr key={user.id} className="border-b border-border/30">
                  <td className="p-4 font-medium">
                    {user.firstName} {user.lastName}
                    {isSelf ? (
                      <span className="ml-2 text-xs text-muted-foreground">(you)</span>
                    ) : null}
                  </td>
                  <td className="p-4">{user.email}</td>
                  <td className="p-4">
                    {manageable && !isSelf ? (
                      <Select
                        value={user.role}
                        onValueChange={(v) => updateRole(user.id, v as UserRole)}
                      >
                        <SelectTrigger className="w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {assignable.map((value) => (
                            <SelectItem key={value} value={value}>
                              {roleLabels[value]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="secondary">{roleLabels[user.role]}</Badge>
                    )}
                  </td>
                  {actor.role === 'superadmin' && (
                    <td className="p-4">{user.restaurantName ?? '—'}</td>
                  )}
                  <td className="p-4">
                    {manageable && !isSelf ? (
                      <Button size="icon" variant="ghost" aria-label={`Delete ${user.firstName} ${user.lastName}`} onClick={() => remove(user.id, `${user.firstName} ${user.lastName}`)}>
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
            {users.filter((user) => roleFilter === 'all' || user.role === roleFilter).length === 0 && (
              <tr>
                <td colSpan={actor.role === 'superadmin' ? 5 : 4} className="p-8 text-center text-muted-foreground">
                  No users for this role.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
