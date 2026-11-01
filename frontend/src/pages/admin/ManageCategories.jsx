import React, { useState, useEffect } from 'react';
import { Tag, Plus, Pencil, Search } from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import {
  getCategories,
  createCategory,
  updateCategory,
  getDepartments,
} from '../../api/departments';
import toast from 'react-hot-toast';

const defaultForm = {
  name: '',
  description: '',
  department_id: '',
  is_active: true,
};

export const ManageCategories = () => {
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [form, setForm] = useState({ ...defaultForm });
  const [isSaving, setIsSaving] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [catRes, deptRes] = await Promise.all([
        getCategories({ is_active: undefined }),
        getDepartments().catch(() => []),
      ]);
      const cats = Array.isArray(catRes) ? catRes : (catRes?.categories || []);
      setCategories(cats);
      const depts = Array.isArray(deptRes) ? deptRes : (deptRes?.departments || []);
      setDepartments(depts);
    } catch (err) {
      console.error('Failed to load categories:', err);
      setError('Could not load category data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreate = () => {
    setEditingCat(null);
    setForm({ ...defaultForm });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingCat(cat);
    setForm({
      name: cat.name || '',
      description: cat.description || '',
      department_id: cat.department_id || '',
      is_active: cat.is_active !== undefined ? cat.is_active : true,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.department_id) {
      toast.error('Category name and department are required.');
      return;
    }
    setIsSaving(true);
    try {
      if (editingCat) {
        await updateCategory(editingCat.id, form);
        toast.success('Category updated successfully!');
      } else {
        await createCategory(form);
        toast.success('Category created successfully!');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Failed to save category.';
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const getDeptName = (deptId) => {
    const d = departments.find((d) => d.id === deptId);
    return d ? d.name : '—';
  };

  const filtered = categories.filter((c) => {
    if (searchTerm.trim() && !(c.name || '').toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (deptFilter && c.department_id !== deptFilter) return false;
    return true;
  });

  return (
    <PageWrapper
      title="Category Management"
      subtitle="Define complaint categories mapped to municipal departments for AI routing."
      action={
        <Button variant="primary" size="md" leftIcon={Plus} onClick={openCreate}>
          Add Category
        </Button>
      }
    >
      {/* Filters */}
      <div className="civic-card mb-6 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <Spinner centered label="Loading categories..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No categories found"
          description="Create complaint categories to enable AI classification."
          actionText="Add Category"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200/80 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Name</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Description</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Department</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Status</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filtered.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-blue-500" />
                      {cat.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">
                    {cat.description || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                    {getDeptName(cat.department_id)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border ${
                        cat.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}
                    >
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={Pencil}
                      onClick={() => openEdit(cat)}
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Create Category'}
        description={editingCat ? `Editing: ${editingCat.name}` : 'Define a new complaint category.'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} isLoading={isSaving}>
              {editingCat ? 'Save Changes' : 'Create Category'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Category Name"
            required
            placeholder="e.g. Water Leakage"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label="Description"
            placeholder="Brief description of this complaint category..."
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          <Select
            label="Department"
            required
            value={form.department_id}
            onChange={(e) => setForm((f) => ({ ...f, department_id: e.target.value }))}
          >
            <option value="">Select Department...</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code})
              </option>
            ))}
          </Select>
          <Select
            label="Status"
            value={form.is_active ? 'active' : 'inactive'}
            onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.value === 'active' }))}
            placeholder={null}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>
      </Modal>
    </PageWrapper>
  );
};

export default ManageCategories;
