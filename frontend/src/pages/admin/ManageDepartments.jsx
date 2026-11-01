import React, { useState, useEffect } from 'react';
import { Building2, Plus, Pencil, Clock, CheckCircle2, XCircle } from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { getDepartments, createDepartment, updateDepartment } from '../../api/departments';
import toast from 'react-hot-toast';

const defaultForm = {
  name: '',
  code: '',
  description: '',
  sla_hours: 72,
  is_active: true,
};

export const ManageDepartments = () => {
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [form, setForm] = useState({ ...defaultForm });
  const [isSaving, setIsSaving] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Fetch all departments including inactive
      const res = await getDepartments({ is_active: undefined });
      const list = Array.isArray(res) ? res : (res?.departments || []);
      setDepartments(list);
    } catch (err) {
      console.error('Failed to load departments:', err);
      setError('Could not load department data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreate = () => {
    setEditingDept(null);
    setForm({ ...defaultForm });
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditingDept(dept);
    setForm({
      name: dept.name || '',
      code: dept.code || '',
      description: dept.description || '',
      sla_hours: dept.sla_hours || 72,
      is_active: dept.is_active !== undefined ? dept.is_active : true,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.code) {
      toast.error('Department name and code are required.');
      return;
    }
    setIsSaving(true);
    try {
      if (editingDept) {
        await updateDepartment(editingDept.id, {
          ...form,
          sla_hours: Number(form.sla_hours),
        });
        toast.success('Department updated successfully!');
      } else {
        await createDepartment({
          ...form,
          sla_hours: Number(form.sla_hours),
        });
        toast.success('Department created successfully!');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Failed to save department.';
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageWrapper
      title="Department Management"
      subtitle="Configure municipal departments, SLA thresholds, and operational status."
      action={
        <Button variant="primary" size="md" leftIcon={Plus} onClick={openCreate}>
          Add Department
        </Button>
      }
    >
      {isLoading ? (
        <Spinner centered label="Loading departments..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : departments.length === 0 ? (
        <EmptyState
          title="No departments configured"
          description="Add the first municipal department to start routing grievances."
          actionText="Add Department"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept) => (
            <div
              key={dept.id}
              className={`civic-card flex flex-col gap-3 p-5 transition-shadow hover:shadow-md ${
                !dept.is_active ? 'opacity-60' : ''
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 leading-tight">{dept.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{dept.code}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border ${
                    dept.is_active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-gray-100 text-gray-500 border-gray-200'
                  }`}
                >
                  {dept.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-500 line-clamp-2">
                {dept.description || 'No description provided.'}
              </p>

              {/* SLA */}
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>SLA: <strong>{dept.sla_hours || 72}h</strong></span>
              </div>

              {/* Footer actions */}
              <div className="border-t border-gray-100 pt-3 mt-auto">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Pencil}
                  onClick={() => openEdit(dept)}
                  className="w-full"
                >
                  Edit Department
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDept ? 'Edit Department' : 'Create Department'}
        description={editingDept ? `Editing: ${editingDept.name}` : 'Configure a new municipal department.'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} isLoading={isSaving}>
              {editingDept ? 'Save Changes' : 'Create Department'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Department Name"
            required
            placeholder="e.g. Water & Sanitation Dept"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label="Department Code"
            required
            placeholder="e.g. WSD"
            value={form.code}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
          />
          <Input
            label="Description"
            placeholder="Brief description of the department's responsibilities..."
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          <Input
            label="SLA Hours"
            type="number"
            placeholder="72"
            value={form.sla_hours}
            onChange={(e) => setForm((f) => ({ ...f, sla_hours: e.target.value }))}
          />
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

export default ManageDepartments;
