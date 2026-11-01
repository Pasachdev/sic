import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Upload,
  CheckCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  MapPin,
  AlertCircle,
  Eye,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import Input, { Textarea, Select } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import AttachmentUpload from '../../components/complaints/AttachmentUpload';
import AIAnalysisCard from '../../components/ai/AIAnalysisCard';
import { createComplaint, uploadAttachment } from '../../api/complaints';
import { getCategories } from '../../api/departments';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export const SubmitComplaint = () => {
  const navigate = useNavigate();

  // Multi-step state: 1 = Details, 2 = Attachments, 3 = Review, 4 = Success
  const [currentStep, setCurrentStep] = useState(1);

  // Form Fields
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    category_id: '',
  });

  const [categories, setCategories] = useState([]);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});

  // Submission & AI Loading States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const data = await getCategories();
        const items = Array.isArray(data) ? data : (data?.categories || data?.items || []);
        setCategories(items);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCats();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.title.trim() || formData.title.trim().length < 10) {
      newErrors.title = 'Title must be at least 10 characters long.';
    } else if (formData.title.trim().length > 500) {
      newErrors.title = 'Title cannot exceed 500 characters.';
    }

    if (!formData.description.trim() || formData.description.trim().length < 20) {
      newErrors.description = 'Description must be at least 20 characters to allow proper AI triaging.';
    } else if (formData.description.trim().length > 2000) {
      newErrors.description = 'Description cannot exceed 2000 characters.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!validateStep1()) return;
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // 1. Create complaint record
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        location: formData.location.trim() || undefined,
        category_id: formData.category_id || undefined,
      };

      const complaintRes = await createComplaint(payload);
      const createdComplaint = complaintRes.complaint || complaintRes;
      const complaintId = createdComplaint.id;
      const uploadFailures = [];

      // 2. Upload attachments if any were selected
      if (files.length > 0 && complaintId) {
        for (const file of files) {
          try {
            await uploadAttachment(complaintId, file);
          } catch (uploadErr) {
            uploadFailures.push(file.name);
          }
        }
      }

      setSubmittedComplaint(createdComplaint);
      setCurrentStep(4); // Success screen
      if (uploadFailures.length) {
        toast.error(`Complaint submitted, but evidence upload failed for: ${uploadFailures.join(', ')}. Please contact support with ${createdComplaint.complaint_number}.`);
      } else {
        toast.success('Complaint lodged and AI analysis triggered!');
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.message || 'Failed to submit complaint. Please try again.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageWrapper
      title="Submit a Civic Complaint"
      subtitle="Report civic, municipal, or infrastructure issues. Our AI will automatically categorize and dispatch to the responsible authority."
      breadcrumbs={
        <div className="flex items-center gap-2">
          <Link to="/citizen/dashboard" className="hover:text-blue-700">Dashboard</Link>
          <span>/</span>
          <span>Submit Complaint</span>
        </div>
      }
    >
      <div className="max-w-3xl mx-auto">
        {/* Step Indicator (Steps 1 to 3) */}
        {currentStep < 4 && (
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {[
                { num: 1, title: 'Details' },
                { num: 2, title: 'Evidence' },
                { num: 3, title: 'Review' },
              ].map((step, idx) => (
                <div key={step.num} className="flex-1 flex items-center">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={clsx(
                        'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors',
                        currentStep === step.num
                          ? 'bg-blue-700 text-white shadow-xs'
                          : currentStep > step.num
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      )}
                    >
                      {currentStep > step.num ? <CheckCircle className="w-4 h-4" /> : step.num}
                    </span>
                    <span
                      className={clsx(
                        'text-xs font-semibold uppercase tracking-wider',
                        currentStep === step.num ? 'text-blue-700' : 'text-slate-500'
                      )}
                    >
                      {step.title}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div
                      className={clsx(
                        'flex-1 h-0.5 mx-4 transition-colors',
                        currentStep > step.num ? 'bg-emerald-500' : 'bg-slate-200'
                      )}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 1: Complaint Information */}
        {currentStep === 1 && (
          <div className="civic-card space-y-6">
            <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
              Step 1: Describe the Civic Issue
            </h3>

            <div className="space-y-4">
              <Input
                label="Complaint Title"
                name="title"
                required
                maxLength={255}
                placeholder="e.g., Severe Pothole and Waterlogging on Elm Street"
                value={formData.title}
                onChange={handleChange}
                error={errors.title}
                helperText={`${formData.title.length}/255 characters (min 10)`}
              />

              <Textarea
                label="Detailed Description"
                name="description"
                required
                maxLength={2000}
                rows={5}
                placeholder="Please describe the exact issue, hazard level, impact on citizens, and how long it has persisted..."
                value={formData.description}
                onChange={handleChange}
                error={errors.description}
                helperText={`${formData.description.length}/2000 characters (min 20)`}
              />

              <Input
                label="Location / Landmark (Optional)"
                name="location"
                placeholder="e.g. In front of City Public School, 4th Cross"
                value={formData.location}
                onChange={handleChange}
                leftIcon={MapPin}
                helperText="Providing landmarks helps field officers locate the site faster."
              />

              {categories.length > 0 && (
                <Select
                  label="Category (Optional — AI will auto-classify if left blank)"
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                  placeholder="Auto-detect using AI (Recommended)"
                >
                  <option value="">Auto-detect with AI (Recommended)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100">
              <Button
                variant="primary"
                size="md"
                onClick={handleNext}
                rightIcon={ArrowRight}
              >
                Continue to Evidence
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Evidence / Attachments */}
        {currentStep === 2 && (
          <div className="civic-card space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 2: Upload Supporting Evidence
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Visual evidence significantly accelerates officer response time and verification.
              </p>
            </div>

            <AttachmentUpload
              files={files}
              onFilesChange={setFiles}
              maxFiles={3}
            />

            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <Button
                variant="secondary"
                size="md"
                onClick={handleBack}
                leftIcon={ArrowLeft}
              >
                Back to Details
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleNext}
                rightIcon={ArrowRight}
              >
                Continue to Review
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Review and Submit */}
        {currentStep === 3 && (
          <div className="civic-card space-y-6">
            <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
              Step 3: Review Your Submission
            </h3>

            <div className="space-y-4 text-sm">
              <div className="p-4 bg-slate-50 rounded-xl space-y-3 border border-slate-100">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Title
                  </span>
                  <p className="font-bold text-slate-900 mt-0.5">{formData.title}</p>
                </div>

                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Description
                  </span>
                  <p className="text-slate-700 whitespace-pre-wrap mt-0.5 leading-relaxed">
                    {formData.description}
                  </p>
                </div>

                {formData.location && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Location
                    </span>
                    <p className="text-slate-800 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {formData.location}
                    </p>
                  </div>
                )}

                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Attached Files ({files.length})
                  </span>
                  {files.length === 0 ? (
                    <p className="text-slate-500 text-xs mt-0.5">No files attached</p>
                  ) : (
                    <ul className="mt-1 list-disc list-inside text-xs text-slate-700">
                      {files.map((f, i) => (
                        <li key={i}>{f.name} ({(f.size / 1024).toFixed(0)} KB)</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* AI Processing notice */}
              <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                <div className="text-xs text-purple-900">
                  <p className="font-semibold">AI Auto-Triage on Submission</p>
                  <p className="mt-0.5 text-purple-700">
                    Upon clicking Submit, GrievEase AI will analyze this grievance, tag urgency, extract key civic entities, and route it to the relevant department.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <Button
                variant="secondary"
                size="md"
                onClick={handleBack}
                disabled={isSubmitting}
                leftIcon={ArrowLeft}
              >
                Back
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleSubmit}
                isLoading={isSubmitting}
              >
                {isSubmitting ? 'Analyzing & Lodging...' : 'Confirm & Submit Complaint'}
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Submission Success & AI Outcome */}
        {currentStep === 4 && submittedComplaint && (
          <div className="civic-card text-center py-8 space-y-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto shadow-sm">
              <CheckCircle className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                LODGED SUCCESSFULLY
              </span>
              <h2 className="text-2xl font-bold text-slate-900 mt-3">
                Complaint Registered
              </h2>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                Your grievance has been safely registered in the municipal database and dispatched for resolution.
              </p>
            </div>

            {/* Tracking Card */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl max-w-sm mx-auto">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                Reference Tracking Number
              </p>
              <p className="font-mono text-xl font-black text-blue-700 mt-1">
                {submittedComplaint.complaint_number || `GRV-${submittedComplaint.id}`}
              </p>
            </div>

            {/* Show AI card if returned */}
            {submittedComplaint.ai_analysis && (
              <div className="text-left mt-6">
                <AIAnalysisCard analysis={submittedComplaint.ai_analysis} />
              </div>
            )}

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to={`/citizen/complaints/${submittedComplaint.id}`}>
                <Button variant="primary" size="md" leftIcon={Eye}>
                  Track Complaint Progress
                </Button>
              </Link>
              <Link to="/citizen/dashboard">
                <Button variant="secondary" size="md">
                  Go to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default SubmitComplaint;
