import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  ArrowRight,
  Sparkles,
  Activity,
  CheckCircle,
  Clock,
  Search,
  FileText,
  Cpu,
  UserCheck,
  Award,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const Landing = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [trackNumber, setTrackNumber] = useState('');

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    if (trackNumber.trim()) {
      if (isAuthenticated) {
        navigate(`/citizen/complaints?search=${encodeURIComponent(trackNumber.trim())}`);
      } else {
        navigate(`/login?redirect=${encodeURIComponent(`/citizen/complaints?search=${trackNumber.trim()}`)}`);
      }
    }
  };

  const getDashboardLink = () => {
    const role = user?.role?.toLowerCase();
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'officer') return '/officer/dashboard';
    return '/citizen/dashboard';
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-100 selection:text-blue-900">
      {/* Navigation */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight text-slate-900">
                  Griev<span className="text-blue-700">Ease</span>
                </span>
                <span className="hidden sm:inline-block ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
                  SFIC 2026
                </span>
              </div>
            </div>

            <nav className="flex items-center gap-3 sm:gap-4">
              {isAuthenticated ? (
                <Link
                  to={getDashboardLink()}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded-xl shadow-xs transition-colors"
                >
                  Go to Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="text-sm font-medium text-slate-700 hover:text-blue-700 px-3 py-2 rounded-lg transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded-xl shadow-xs transition-colors"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28 border-b border-slate-200/60 bg-linear-to-b from-blue-50/40 via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/70 text-blue-800 text-xs font-semibold uppercase tracking-wider mb-6">
            <Sparkles className="w-4 h-4 text-blue-700" />
            Civic Redressal Powered by Artificial Intelligence
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 max-w-4xl mx-auto leading-tight sm:leading-tight">
            Your Voice, <span className="text-blue-700">Resolved.</span>
          </h1>

          <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg text-slate-600 leading-relaxed">
            Experience modern, transparent public grievance redressal. From municipal sanitation to public infrastructure, lodge your complaint with automated department triaging and real-time SLA accountability.
          </p>

          {/* CTAs */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to={isAuthenticated ? '/citizen/submit' : '/login'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold px-6 py-3.5 rounded-xl shadow-md transition-all text-sm"
            >
              <span>Submit a Complaint</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {/* Quick Track Input */}
            <form
              onSubmit={handleTrackSubmit}
              className="w-full sm:w-auto flex items-center bg-white border border-slate-300 rounded-xl p-1 shadow-xs hover:border-slate-400 focus-within:ring-2 focus-within:ring-blue-600"
            >
              <Search className="w-4 h-4 text-slate-400 ml-2.5 shrink-0" />
              <input
                type="text"
                placeholder="Track ID (e.g. GRV-2026-001)"
                value={trackNumber}
                onChange={(e) => setTrackNumber(e.target.value)}
                className="px-2.5 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none bg-transparent w-48"
              />
              <button
                type="submit"
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg transition-colors shrink-0"
              >
                Track Status
              </button>
            </form>
          </div>

          {/* Stats Bar */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto pt-10 border-t border-slate-200/80">
            <div className="civic-card bg-white/80 p-4">
              <p className="text-3xl font-extrabold text-blue-700">10</p>
              <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-wider">
                Civic Categories
              </p>
            </div>
            <div className="civic-card bg-white/80 p-4">
              <p className="text-3xl font-extrabold text-emerald-600">4</p>
              <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-wider">
                Priority Levels
              </p>
            </div>
            <div className="civic-card bg-white/80 p-4">
              <p className="text-3xl font-extrabold text-purple-700">AI + Human</p>
              <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-wider">
                Reviewable Triage
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards (3 columns) */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-700">
              Transforming Governance
            </h2>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              Citizen-First Resolution Engineered for Accuracy
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="rounded-2xl border border-slate-200/80 p-7 bg-slate-50/50 hover:border-blue-300 hover:shadow-lg transition-all">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-700 mb-5">
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">
                AI-Powered Tagging
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Smart natural language understanding scans descriptions and visual evidence to auto-classify department jurisdiction, urgency level, and sentiment in seconds.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="rounded-2xl border border-slate-200/80 p-7 bg-slate-50/50 hover:border-blue-300 hover:shadow-lg transition-all">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700 mb-5">
                <Activity className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">
                Real-Time Tracking
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Complete lifecycle visibility. Every milestone — from ingestion and officer dispatch to inspection and closure — is recorded on an immutable timeline.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="rounded-2xl border border-slate-200/80 p-7 bg-slate-50/50 hover:border-blue-300 hover:shadow-lg transition-all">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 mb-5">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">
                Transparent Accountability
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Automated Service Level Agreements (SLAs) trigger escalations if resolution delays occur. Citizens can rate redressal quality or reopen cases if unresolved.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works (4 steps) */}
      <section className="py-16 sm:py-24 bg-slate-50 border-t border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-700">
              Simple 4-Step Process
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              From Grievance Submission to Verified Closure
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Lodge Grievance',
                desc: 'Describe the civic concern, specify the location, and attach supporting photos or documentation.',
                icon: FileText,
              },
              {
                step: '02',
                title: 'AI Triaging',
                desc: 'Model identifies urgency, extracts key parameters, and routes the ticket to the responsible department.',
                icon: Cpu,
              },
              {
                step: '03',
                title: 'Officer Action',
                desc: 'Field officers investigate on-site, upload progress updates, and execute corrective repairs.',
                icon: UserCheck,
              },
              {
                step: '04',
                title: 'Redressal & Rating',
                desc: 'Citizen is notified upon completion, reviews evidence, and rates the quality of resolution.',
                icon: Award,
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="civic-card relative bg-white border border-slate-200/70 p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-mono text-2xl font-black text-blue-700/30">
                        {item.step}
                      </span>
                      <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <h4 className="text-base font-bold text-slate-900 mb-2">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <span className="text-lg font-bold text-white tracking-tight">
                  Griev<span className="text-blue-400">Ease</span>
                </span>
                <p className="text-xs text-slate-400">
                  Civic Grievance Redressal System • SFIC 2026 Initiative
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
              <Link to="/login" className="hover:text-white transition-colors">
                Officer Login
              </Link>
              <Link to="/login" className="hover:text-white transition-colors">
                Admin Console
              </Link>
              <Link to="/register" className="hover:text-white transition-colors">
                Citizen Portal
              </Link>
              <span>Built for Municipal Governance</span>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-800 text-center text-xs text-slate-500">
            &copy; {new Date().getFullYear()} GrievEase Redressal Infrastructure. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
