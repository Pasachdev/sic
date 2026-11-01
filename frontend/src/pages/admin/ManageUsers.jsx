import React, { useState, useEffect } from 'react';
import {
  Search,
  UserPlus,
  RefreshCw,
  Users,
  ShieldCheck,
  UserCog,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { getUsers, createUser, updateUser } from '../../api/users';
import { getDepartments } from '../../api/departments';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const ROLE_VARIANT = {
  admin: 'danger',
  officer: 'primary',
  citizen: 'success',
};

const defaultForm = {
  full_name: '',
  email: '',
  phone: '',
  password: '',
  role: 'officer',
  department_id: '',
};

export const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  // Create modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [form, setForm] = useState({ ...defaultForm });
  const [isSaving, setIsSaving] = useState(false);

  // Toggle loading per user
  const [togglingId, setTogglingId] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [usersRes, deptsRes] = await Promise.all([
        getUsers(),
        getDepartments().catch(() => []),
      ]);
      const userList = Array.isArray(usersRes) ? usersRes : (usersRes?.items || []);
      setUsers(userList);
      const deptList = Array.isArray(deptsRes) ? deptsRes : (deptsRes?.departments || []);
      setDepartments(deptList);
    } catch (err) {
      console.error('Failed to load users:', err);
      setError('Could not load user data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleActive = async (user) => {
    setTogglingId(user.id);
    try {
      await updateUser(user.id, { is_active: !user.is_active });
      toast.success(`User ${user.is_active ? 'deactivated' : 'activated'} successfully`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update user status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateUser = async () => {
    if (!form.full_name || !form.email || !form.password) {
      toast.error('Name, email, and password are required.');
      return;
    }
    setIsSaving(true);
    try {
      await createUser({
        ...form,
        department_id: form.department_id || undefined,
      });
      toast.success('User created successfully!');
      setCreateModalOpen(false);
      setForm({ ...defaultForm });
      fetchData();
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Failed to create user.';
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const filtered = users.filter((u) => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      if (
        !(u.full_name || '').toLowerCase().includes(q) &&
        !(u.email || '').toLowerCase().includes(q)
      ) return false;
    }
    if (roleFilter && u.role !== roleFilter) return false;
    if (activeFilter === 'active' && !u.is_active) return false;
    if (activeFilter === 'inactive' && u.is_active) return false;
    return true;
  });

  const getDeptName = (deptId) => {
    const d = departments.find((d) => d.id === deptId);
    return d ? d.name : '—';
  };

  return (
    <PageWrapper
      title="User Management"
      subtitle="Create and manage citizen, officer, and administrator accounts across the civic platform."
      action={
        <Button
          variant="primary"
          size="md"
          leftIcon={UserPlus}
          onClick={() => {
            setForm({ ...defaultForm });
            setCreateModalOpen(true);
          }}
        >
          Add User
        </Button>
      }
    >
      {/* Filters */}
      <div className="civic-card mb-6 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
          >
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="officer">Officer</option>
            <option value="citizen">Citizen</option>
          </select>
          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <Spinner centered label="Loading users..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No users found"
          description="No users match the current filters."
          actionText="Clear Filters"
          onAction={() => { setSearchTerm(''); setRoleFilter(''); setActiveFilter(''); }}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200/80 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Name</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Email</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Role</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Department</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Status</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Joined</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    {u.full_name}
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-xs">{u.email}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Badge variant={ROLE_VARIANT[u.role] || 'default'} size="sm">
                      {u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                    {u.department_id ? getDeptName(u.department_id) : '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {u.created_at ? format(new Date(u.created_at), 'MMM dd, yyyy') : '—'}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Button
                      variant={u.is_active ? 'danger' : 'secondary'}
                      size="sm"
                      isLoading={togglingId === u.id}
                      leftIcon={u.is_active ? ToggleLeft : ToggleRight}
                      onClick={() => handleToggleActive(u)}
                    >
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create User Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create New User"
        description="Add a new officer, admin, or citizen account to the platform."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateUser} isLoading={isSaving}>
              Create User
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Full Name"
            required
            placeholder="e.g. Rajesh Kumar"
            value={form.full_name}
            onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
          />
          <Input
            label="Email Address"
            type="email"
            required
            placeholder="user@grievease.gov"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <Input
            label="Phone Number"
            placeholder="+91-9876543210"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
          <Input
            label="Password"
            type="password"
            required
            placeholder="Min. 8 characters"
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          />
          <Select
            label="Role"
            required
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            placeholder={null}
          >
            <option value="officer">Officer</option>
            <option value="admin">Admin</option>
            <option value="citizen">Citizen</option>
          </Select>
          <Select
            label="Department (optional)"
            value={form.department_id}
            onChange={(e) => setForm((f) => ({ ...f, department_id: e.target.value }))}
          >
            <option value="">No Department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code})
              </option>
            ))}
          </Select>
        </div>
      </Modal>
    </PageWrapper>
  );
};

export default ManageUsers;
