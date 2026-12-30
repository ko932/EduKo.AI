import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  GraduationCap,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppView, CampusPassApplicationView, CampusPassStatus, User } from '../types';
import {
  fetchMyCampusPass,
  fetchPrivateDocumentBlobUrl,
  purgeCampusPassDocuments,
  submitCampusPassApplication,
} from '../services/subscriptionService';

interface CampusPassPortalProps {
  user: User | null;
  onNavigate: (view: AppView) => void;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

const STATUS_DETAILS: Record<
  CampusPassStatus,
  { label: string; style: string; summary: string }
> = {
  not_submitted: {
    label: 'Not submitted',
    style: 'bg-zinc-500/15 border-zinc-400/30 text-zinc-300',
    summary: 'Submit your valid student ID and latest college fee receipt to apply.',
  },
  pending_review: {
    label: 'Pending review',
    style: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
    summary: 'Our verification team is reviewing your documents privately.',
  },
  approved: {
    label: 'Approved',
    style: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
    summary: 'Your enrollment is verified! Unlock Eduko Scholar Annual at ₹1,799.',
  },
  rejected: {
    label: 'Rejected',
    style: 'bg-rose-500/15 border-rose-400/35 text-rose-300',
    summary: 'Your submission could not be approved. Review notes below and resubmit.',
  },
  additional_info_required: {
    label: 'Additional info required',
    style: 'bg-orange-500/15 border-orange-400/35 text-orange-300',
    summary: 'Please upload clearer or updated enrollment proof as requested.',
  },
  expired: {
    label: 'Expired',
    style: 'bg-zinc-500/15 border-zinc-400/30 text-zinc-300',
    summary: 'Your verification period expired. Resubmit current enrollment documents to renew.',
  },
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

const CampusPassPortal: React.FC<CampusPassPortalProps> = ({ user, onNavigate }) => {
  const isSignedIn = Boolean(user && user.id !== 'guest');

  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState<CampusPassApplicationView | null>(null);
  const [fullName, setFullName] = useState(user?.name || '');
  const [collegeName, setCollegeName] = useState(user?.collegeName || '');
  const [studentIdFile, setStudentIdFile] = useState<{ name: string; dataUrl: string } | null>(
    null
  );
  const [feeReceiptFile, setFeeReceiptFile] = useState<{ name: string; dataUrl: string } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [purging, setPurging] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    url: string;
    mimeType: string;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const loadStatus = useCallback(async () => {
    if (!isSignedIn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchMyCampusPass();
      setApplication(res.application);
      if (res.application) {
        setFullName(res.application.fullName);
        setCollegeName(res.application.collegeName);
      }
    } catch (err: any) {
      setFeedback({ success: false, message: err?.message || 'Unable to load verification status.' });
    } finally {
      setLoading(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    return () => {
      if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    };
  }, [previewDoc]);

  const handleFilePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'student_id' | 'fee_receipt'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      setFeedback({
        success: false,
        message: 'Only JPG, PNG, WebP images or PDF documents are accepted.',
      });
      e.target.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      setFeedback({
        success: false,
        message: 'Each verification document must be 5 MB or smaller.',
      });
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      if (kind === 'student_id') setStudentIdFile({ name: file.name, dataUrl });
      else setFeeReceiptFile({ name: file.name, dataUrl });
      setFeedback(null);
    } catch (err: any) {
      setFeedback({ success: false, message: err?.message || 'Failed to read selected file.' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSignedIn) {
      onNavigate(AppView.LOGIN);
      return;
    }
    if (!studentIdFile || !feeReceiptFile) {
      setFeedback({
        success: false,
        message: 'Please attach both your Student ID card and latest college fee receipt.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await submitCampusPassApplication({
        fullName: fullName.trim(),
        email: user.email,
        collegeName: collegeName.trim(),
        studentIdBase64: studentIdFile.dataUrl,
        feeReceiptBase64: feeReceiptFile.dataUrl,
      });
      setApplication(res.application);
      setStudentIdFile(null);
      setFeeReceiptFile(null);
      setFeedback({
        success: true,
        message: 'Verification submitted securely. Your files are stored privately for review.',
      });
    } catch (err: any) {
      setFeedback({ success: false, message: err?.message || 'Submission failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreviewDoc = async (docId: string, title: string) => {
    setLoadingPreview(true);
    setFeedback(null);
    try {
      const res = await fetchPrivateDocumentBlobUrl(docId);
      setPreviewDoc({ title, url: res.url, mimeType: res.mimeType });
    } catch (err: any) {
      setFeedback({ success: false, message: err?.message || 'Could not preview document.' });
    } finally {
      setLoadingPreview(false);
    }
  };

  const handlePurgeDocs = async () => {
    if (!application) return;
    setPurging(true);
    setFeedback(null);
    try {
      const res = await purgeCampusPassDocuments(application.id);
      setApplication(res.application);
      setFeedback({
        success: true,
        message: 'Your uploaded verification documents have been permanently deleted from the private vault.',
      });
    } catch (err: any) {
      setFeedback({ success: false, message: err?.message || 'Unable to delete documents.' });
    } finally {
      setPurging(false);
    }
  };

  const status: CampusPassStatus = application?.status || 'not_submitted';
  const statusInfo = STATUS_DETAILS[status];
  const canResubmit =
    status !== 'approved' ||
    Boolean(application?.expiresAt && new Date(application.expiresAt).getTime() <= Date.now());

  if (!isSignedIn) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#00d1ff]/10 border border-[#00d1ff]/25 flex items-center justify-center mx-auto text-[#00d1ff]">
          <GraduationCap size={30} />
        </div>
        <h1 className="text-2xl font-bold text-white">Eduko Campus Pass Portal</h1>
        <p className="text-sm text-zinc-400">
          Sign in with your Eduko account to verify college enrollment and unlock Eduko Scholar
          Annual for ₹1,799/year (50% off).
        </p>
        <button
          type="button"
          onClick={() => onNavigate(AppView.LOGIN)}
          className="px-6 py-3 rounded-2xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold uppercase tracking-wider transition-colors"
        >
          Sign In to Continue
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-20 space-y-8 px-1 sm:px-2">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate(AppView.PRICING)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={15} />
          Back to Plans & Pricing
        </button>
        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
          <Lock size={13} />
          Private Verification Vault
        </span>
      </div>

      {/* Hero Header */}
      <div className="rounded-3xl bg-[#0a1222]/90 border border-[#00d1ff]/25 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00d1ff]/12 border border-[#00d1ff]/30 text-[#00d1ff] text-[10px] font-bold uppercase tracking-wider">
            <GraduationCap size={13} />
            Student Verification Program
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Eduko Campus Pass — ₹1,799/year
          </h1>
          <p className="text-sm text-zinc-400">
            50% off the ₹3,588 equivalent of twelve monthly Scholar payments. Exclusively for
            currently enrolled college & university students.
          </p>
        </div>

        <div className="shrink-0 space-y-2 text-left md:text-right">
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${statusInfo.style}`}
          >
            <Clock size={13} />
            {statusInfo.label}
          </span>
          {application?.expiresAt && status === 'approved' && (
            <p className="text-[11px] text-zinc-400">
              Valid until {new Date(application.expiresAt).toLocaleDateString('en-IN')}
            </p>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 text-sm ${
            feedback.success
              ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-400/30 text-rose-200'
          }`}
        >
          {feedback.success ? (
            <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-400" />
          ) : (
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-400" />
          )}
          <span className="flex-1">{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-60 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center text-sm text-zinc-400 gap-2">
          <Loader2 size={18} className="animate-spin text-[#00d1ff]" />
          Loading your verification record...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Status Card */}
            <div className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-white">Verification Status</h2>
                {status === 'approved' && (
                  <button
                    type="button"
                    onClick={() => onNavigate(AppView.PRICING)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold transition-colors"
                  >
                    Unlock ₹1,799 Checkout
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
              <p className="text-sm text-zinc-300">{statusInfo.summary}</p>
              {application?.reviewerNote && (
                <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-zinc-200">
                  <span className="font-semibold text-[#00d1ff] block mb-1">Reviewer Note</span>
                  {application.reviewerNote}
                </div>
              )}

              {/* Stored Documents Quick View */}
              {application && (application.studentIdDoc || application.feeReceiptDoc) && (
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    Submitted Private Documents
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {application.studentIdDoc && (
                      <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white">Student ID</p>
                          <p className="text-[11px] text-zinc-500">
                            {application.studentIdDoc.deletedAt
                              ? 'Purged from vault'
                              : `${(application.studentIdDoc.sizeBytes / 1024).toFixed(0)} KB · Private`}
                          </p>
                        </div>
                        {!application.studentIdDoc.deletedAt && (
                          <button
                            type="button"
                            disabled={loadingPreview}
                            onClick={() =>
                              handlePreviewDoc(application.studentIdDoc!.docId, 'Student ID Document')
                            }
                            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#00d1ff]"
                            title="Preview private document"
                          >
                            <Eye size={14} />
                          </button>
                        )}
                      </div>
                    )}
                    {application.feeReceiptDoc && (
                      <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white">Fee Receipt</p>
                          <p className="text-[11px] text-zinc-500">
                            {application.feeReceiptDoc.deletedAt
                              ? 'Purged from vault'
                              : `${(application.feeReceiptDoc.sizeBytes / 1024).toFixed(0)} KB · Private`}
                          </p>
                        </div>
                        {!application.feeReceiptDoc.deletedAt && (
                          <button
                            type="button"
                            disabled={loadingPreview}
                            onClick={() =>
                              handlePreviewDoc(application.feeReceiptDoc!.docId, 'College Fee Receipt')
                            }
                            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#00d1ff]"
                            title="Preview private document"
                          >
                            <Eye size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {(!application.studentIdDoc?.deletedAt || !application.feeReceiptDoc?.deletedAt) && (
                    <button
                      type="button"
                      disabled={purging}
                      onClick={handlePurgeDocs}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300 hover:text-rose-200 transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      {purging ? 'Deleting...' : 'Permanently delete my uploaded documents'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Application Form */}
            {canResubmit && (
              <form
                onSubmit={handleSubmit}
                className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-6 space-y-5"
              >
                <div>
                  <h2 className="text-base font-bold text-white">
                    {application ? 'Resubmit Verification Documents' : 'Submit Student Verification'}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    All fields and both documents are required. Files are validated server-side for
                    authentic type and duplicate detection.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="As printed on your Student ID"
                      className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#00d1ff]/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">
                      Registered Eduko Email
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={user?.email || ''}
                      className="w-full bg-white/[0.02] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-400 cursor-not-allowed outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    College / University Name
                  </label>
                  <input
                    type="text"
                    required
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    placeholder="e.g. National Institute of Technology, Surathkal"
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#00d1ff]/50"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Student ID Upload */}
                  <label className="rounded-2xl border border-dashed border-white/20 hover:border-[#00d1ff]/50 bg-white/[0.02] p-5 flex flex-col items-center text-center gap-2 cursor-pointer transition-colors">
                    {studentIdFile ? (
                      <FileCheck2 size={24} className="text-emerald-400" />
                    ) : (
                      <Upload size={24} className="text-[#00d1ff]" />
                    )}
                    <span className="text-xs font-semibold text-white">Valid Student ID Card</span>
                    <span className="text-[11px] text-zinc-400 truncate max-w-full">
                      {studentIdFile ? studentIdFile.name : 'JPG, PNG, WebP or PDF · max 5 MB'}
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      className="sr-only"
                      onChange={(e) => handleFilePick(e, 'student_id')}
                    />
                  </label>

                  {/* Fee Receipt Upload */}
                  <label className="rounded-2xl border border-dashed border-white/20 hover:border-[#00d1ff]/50 bg-white/[0.02] p-5 flex flex-col items-center text-center gap-2 cursor-pointer transition-colors">
                    {feeReceiptFile ? (
                      <FileCheck2 size={24} className="text-emerald-400" />
                    ) : (
                      <Upload size={24} className="text-[#00d1ff]" />
                    )}
                    <span className="text-xs font-semibold text-white">
                      Latest College Fee Receipt
                    </span>
                    <span className="text-[11px] text-zinc-400 truncate max-w-full">
                      {feeReceiptFile ? feeReceiptFile.name : 'JPG, PNG, WebP or PDF · max 5 MB'}
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      className="sr-only"
                      onChange={(e) => handleFilePick(e, 'fee_receipt')}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-2xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {submitting && <Loader2 size={15} className="animate-spin" />}
                  {submitting ? 'Uploading Securely...' : 'Submit for Verification'}
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Privacy & Deletion Policy */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-300">
                <ShieldCheck size={18} />
                <h3 className="text-sm font-bold text-white">Document Privacy & Deletion Policy</h3>
              </div>
              <ul className="space-y-3 text-xs text-zinc-400 leading-relaxed">
                <li>
                  <strong className="text-zinc-200">Private vault storage:</strong> Documents are
                  never saved in public web directories or exposed via shareable URLs.
                </li>
                <li>
                  <strong className="text-zinc-200">Authorized review only:</strong> Access is
                  strictly limited to you and verified Campus Pass administrators, and every view
                  is recorded in the audit log.
                </li>
                <li>
                  <strong className="text-zinc-200">Validation & duplicate checks:</strong> File
                  headers are inspected server-side and hashed to prevent duplicate reuse across
                  accounts.
                </li>
                <li>
                  <strong className="text-zinc-200">Retention & deletion:</strong> Raw verification
                  files are scheduled for purge 30 days after final review decision, and you can
                  permanently delete your uploaded files at any time from this portal.
                </li>
              </ul>
            </div>

            <div className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-6 space-y-3">
              <h3 className="text-sm font-bold text-white">Acceptable Proof Checklist</h3>
              <ul className="space-y-2 text-xs text-zinc-400">
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#00d1ff] shrink-0 mt-0.5" />
                  Clear photo or PDF showing full name, college name, and current validity year.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#00d1ff] shrink-0 mt-0.5" />
                  Latest semester or annual tuition fee receipt matching the same student name.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#00d1ff] shrink-0 mt-0.5" />
                  Account email matches your signed-in Eduko profile.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Authenticated Private Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full max-w-3xl rounded-3xl bg-[#0b111f] border border-white/15 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <Lock size={14} className="text-emerald-400" />
                {previewDoc.title}
              </span>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-4 bg-black/40 max-h-[75vh] overflow-auto flex items-center justify-center">
              {previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.title}
                  className="w-full h-[65vh] rounded-xl bg-white"
                />
              ) : (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  className="max-h-[65vh] w-auto rounded-xl object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampusPassPortal;
