import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { AppTheme, User } from '../types';
import {
  clearOnboardingDraft,
  formatAuthError,
  loadOnboardingDraft,
  registerUser,
  resendVerificationEmail,
  saveOnboardingDraft,
  updateUserProfile,
} from '../services/authService';
import { INDIAN_EXAMS } from '../constants';

interface OnboardingWizardProps {
  existingUser?: User | null;
  appTheme?: AppTheme;
  onComplete: (user: User) => void;
  onBackToLogin?: () => void;
}

const GOAL_OPTIONS = [
  'Academic excellence',
  'Competitive examinations',
  'Government examinations',
  'Skill development',
  'Coding and technology',
  'Career preparation',
  'Personal learning',
];

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Data Structures',
  'English',
  'History',
  'Geography',
  'Polity',
  'Economics',
  'Reasoning',
];

const LEARNING_METHODS = [
  'Visual learning',
  'Reading and notes',
  'Video lectures',
  'Practice questions',
  'Interactive AI tutoring',
  'Listening and voice learning',
  'A combination of methods',
];

const AVATAR_PRESETS = [
  'https://api.dicebear.com/7.x/initials/svg?seed=Student&backgroundColor=ff6b2c',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=EdukoA',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=EdukoB',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=EdukoC',
];

function computePasswordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 20, label: 'Weak', color: 'bg-rose-500' };
  if (score <= 3) return { score: 60, label: 'Fair', color: 'bg-amber-500' };
  return { score: 100, label: 'Strong', color: 'bg-emerald-500' };
}

function toggleInList(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

const STEPS = [
  { id: 1, label: 'Account' },
  { id: 2, label: 'Education' },
  { id: 3, label: 'Goals' },
  { id: 4, label: 'Preferences' },
  { id: 5, label: 'Profile' },
];

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  existingUser,
  appTheme = 'obsidian',
  onComplete,
  onBackToLogin,
}) => {
  const isLight = appTheme === 'light';
  const [createdUser, setCreatedUser] = useState<User | null>(existingUser || null);
  const [step, setStep] = useState<number>(() => {
    if (existingUser?.id) {
      const draft = loadOnboardingDraft(existingUser.id);
      if (draft?.step && draft.step >= 2 && draft.step <= 5) return draft.step;
      return 2;
    }
    return 1;
  });

  // Step 1
  const [fullName, setFullName] = useState(existingUser?.name || '');
  const [email, setEmail] = useState(existingUser?.email || '');
  const [phoneNumber, setPhoneNumber] = useState(existingUser?.phoneNumber || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);

  // Step 2
  const [educationLevel, setEducationLevel] = useState<
    'school' | 'college' | 'competitive' | 'professional'
  >(existingUser?.educationLevel || 'college');
  const [institution, setInstitution] = useState(
    existingUser?.institution || existingUser?.collegeName || existingUser?.schoolName || ''
  );
  const [university, setUniversity] = useState(existingUser?.university || '');
  const [board, setBoard] = useState(existingUser?.board || 'CBSE');
  const [classLevel, setClassLevel] = useState(existingUser?.classLevel || 'Class 12');
  const [stream, setStream] = useState(existingUser?.stream || 'Science (PCM)');
  const [course, setCourse] = useState(existingUser?.course || '');
  const [branch, setBranch] = useState(existingUser?.branch || '');
  const [semester, setSemester] = useState(existingUser?.semester || 'Semester 1');
  const [academicYear, setAcademicYear] = useState(existingUser?.academicYear || '2026–27');
  const [studyStatus, setStudyStatus] = useState(existingUser?.studyStatus || 'Full-time student');
  const [attemptYear, setAttemptYear] = useState(existingUser?.attemptYear || '2027');
  const [prepStage, setPrepStage] = useState(existingUser?.prepStage || 'Building fundamentals');
  const [targetExams, setTargetExams] = useState<string[]>(
    existingUser?.targetExams || (existingUser?.targetExam ? [existingUser.targetExam] : [])
  );

  // Step 3
  const [learningGoals, setLearningGoals] = useState<string[]>(existingUser?.learningGoals || []);
  const [primaryGoal, setPrimaryGoal] = useState(existingUser?.primaryGoal || '');
  const [preferredSubjects, setPreferredSubjects] = useState<string[]>(
    existingUser?.preferredSubjects || []
  );
  const [weakSubjectsText, setWeakSubjectsText] = useState(
    (existingUser?.weakSubjects || []).join(', ')
  );
  const [improveTopicsText, setImproveTopicsText] = useState(
    (existingUser?.improveTopics || []).join(', ')
  );

  // Step 4
  const [learningStyle, setLearningStyle] = useState<string[]>(
    existingUser?.learningStyle || ['A combination of methods']
  );
  const [preferredLanguage, setPreferredLanguage] = useState(
    existingUser?.preferredLanguage || 'English'
  );
  const [dailyStudyTarget, setDailyStudyTarget] = useState(
    existingUser?.dailyStudyTarget || '2 hours'
  );
  const [studySchedule, setStudySchedule] = useState(existingUser?.studySchedule || 'Evening');
  const [difficultyLevel, setDifficultyLevel] = useState(
    existingUser?.difficultyLevel || 'Intermediate'
  );
  const [explanationStyle, setExplanationStyle] = useState(
    existingUser?.explanationStyle || 'Step-by-step with examples'
  );

  // Step 5
  const [displayName, setDisplayName] = useState(existingUser?.name || '');
  const [bio, setBio] = useState(existingUser?.bio || '');
  const [avatar, setAvatar] = useState(existingUser?.avatar || AVATAR_PRESETS[0]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const pwStrength = useMemo(() => computePasswordStrength(password), [password]);

  // Recover draft when resuming incomplete onboarding
  useEffect(() => {
    const uid = existingUser?.id || createdUser?.id;
    if (!uid) return;
    const draft = loadOnboardingDraft(uid);
    if (!draft) return;
    if (draft.educationLevel) setEducationLevel(draft.educationLevel);
    if (draft.institution) setInstitution(draft.institution);
    if (draft.university) setUniversity(draft.university);
    if (draft.board) setBoard(draft.board);
    if (draft.classLevel) setClassLevel(draft.classLevel);
    if (draft.stream) setStream(draft.stream);
    if (draft.course) setCourse(draft.course);
    if (draft.branch) setBranch(draft.branch);
    if (draft.semester) setSemester(draft.semester);
    if (draft.academicYear) setAcademicYear(draft.academicYear);
    if (draft.studyStatus) setStudyStatus(draft.studyStatus);
    if (draft.attemptYear) setAttemptYear(draft.attemptYear);
    if (draft.prepStage) setPrepStage(draft.prepStage);
    if (Array.isArray(draft.targetExams)) setTargetExams(draft.targetExams);
    if (Array.isArray(draft.learningGoals)) setLearningGoals(draft.learningGoals);
    if (draft.primaryGoal) setPrimaryGoal(draft.primaryGoal);
    if (Array.isArray(draft.preferredSubjects)) setPreferredSubjects(draft.preferredSubjects);
    if (Array.isArray(draft.weakSubjects)) setWeakSubjectsText(draft.weakSubjects.join(', '));
    if (Array.isArray(draft.improveTopics)) setImproveTopicsText(draft.improveTopics.join(', '));
    if (Array.isArray(draft.learningStyle)) setLearningStyle(draft.learningStyle);
    if (draft.preferredLanguage) setPreferredLanguage(draft.preferredLanguage);
    if (draft.dailyStudyTarget) setDailyStudyTarget(draft.dailyStudyTarget);
    if (draft.studySchedule) setStudySchedule(draft.studySchedule);
    if (draft.difficultyLevel) setDifficultyLevel(draft.difficultyLevel);
    if (draft.explanationStyle) setExplanationStyle(draft.explanationStyle);
    if (draft.bio) setBio(draft.bio);
  }, [existingUser?.id]);

  // Save draft automatically on changes
  useEffect(() => {
    const uid = createdUser?.id || existingUser?.id;
    if (!uid) return;
    saveOnboardingDraft(uid, {
      step,
      educationLevel,
      institution,
      university,
      board,
      classLevel,
      stream,
      course,
      branch,
      semester,
      academicYear,
      studyStatus,
      attemptYear,
      prepStage,
      targetExams,
      learningGoals,
      primaryGoal,
      preferredSubjects,
      weakSubjects: weakSubjectsText.split(',').map((s) => s.trim()).filter(Boolean),
      improveTopics: improveTopicsText.split(',').map((s) => s.trim()).filter(Boolean),
      learningStyle,
      preferredLanguage,
      dailyStudyTarget,
      studySchedule,
      difficultyLevel,
      explanationStyle,
      bio,
    });
  }, [
    createdUser?.id,
    existingUser?.id,
    step,
    educationLevel,
    institution,
    university,
    board,
    classLevel,
    stream,
    course,
    branch,
    semester,
    academicYear,
    studyStatus,
    attemptYear,
    prepStage,
    targetExams,
    learningGoals,
    primaryGoal,
    preferredSubjects,
    weakSubjectsText,
    improveTopicsText,
    learningStyle,
    preferredLanguage,
    dailyStudyTarget,
    studySchedule,
    difficultyLevel,
    explanationStyle,
    bio,
  ]);

  const shell = isLight
    ? 'text-white'
    : 'text-white';
  const card = isLight
    ? 'card-glass'
    : 'card-glass';
  const inputCls = isLight
    ? 'bg-white/[0.04] border-white/10 text-white placeholder:text-zinc-500 focus:border-[#00d1ff]/60'
    : 'bg-white/[0.04] border-white/10 text-white placeholder:text-zinc-500 focus:border-[#00d1ff]/60';
  const muted = isLight ? 'text-zinc-400' : 'text-zinc-400';

  const handleStep1Next = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (createdUser) {
      setDisplayName(fullName || createdUser.name);
      setStep(2);
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const user = await registerUser(email.trim(), password, fullName.trim(), phoneNumber.trim());
      setCreatedUser(user);
      setDisplayName(user.name);
      setAvatar(user.avatar || AVATAR_PRESETS[0]);
      setVerificationSent(true);
      setNotice('Account created! We sent a verification link to your email.');
      setStep(2);
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP profile picture.');
      return;
    }
    if (file.size > 350 * 1024) {
      setError('Please pick a profile image under 350 KB (or select one of the presets).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAvatar(String(reader.result || AVATAR_PRESETS[0]));
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleFinish = async () => {
    const activeUser = createdUser || existingUser;
    if (!activeUser) return;
    setBusy(true);
    setError(null);

    const cleanWeak = weakSubjectsText.split(',').map((s) => s.trim()).filter(Boolean);
    const cleanImprove = improveTopicsText.split(',').map((s) => s.trim()).filter(Boolean);
    const finalName = displayName.trim() || fullName.trim() || activeUser.name;
    const primaryExam = targetExams[0] || activeUser.targetExam || 'JEE Main';

    const updates: Partial<User> = {
      name: finalName.slice(0, 100),
      avatar,
      bio: bio.trim().slice(0, 500),
      phoneNumber: phoneNumber.trim() || undefined,
      educationLevel,
      institution: institution.trim(),
      schoolName: educationLevel === 'school' ? institution.trim() : activeUser.schoolName,
      collegeName: educationLevel === 'college' ? institution.trim() : activeUser.collegeName,
      university: university.trim(),
      board: educationLevel === 'school' ? board : undefined,
      classLevel: educationLevel === 'school' ? classLevel : undefined,
      stream: educationLevel === 'school' ? stream : undefined,
      course: educationLevel === 'college' ? course.trim() : undefined,
      branch: educationLevel === 'college' ? branch.trim() : undefined,
      semester: educationLevel === 'college' ? semester : undefined,
      academicYear: academicYear.trim(),
      studyStatus,
      attemptYear: educationLevel === 'competitive' ? attemptYear : undefined,
      prepStage: educationLevel === 'competitive' ? prepStage : undefined,
      grade:
        educationLevel === 'school'
          ? classLevel
          : educationLevel === 'college'
          ? semester
          : prepStage,
      targetExam: primaryExam,
      targetExams,
      learningGoals,
      primaryGoal: primaryGoal || learningGoals[0] || '',
      preferredSubjects,
      weakSubjects: cleanWeak,
      improveTopics: cleanImprove,
      learningStyle,
      preferredLanguage,
      dailyStudyTarget,
      studySchedule,
      difficultyLevel,
      explanationStyle,
      onboardingCompleted: true,
    };

    try {
      await updateUserProfile(activeUser.id, updates);
      clearOnboardingDraft(activeUser.id);
      onComplete({ ...activeUser, ...updates });
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const chipClass = (active: boolean) =>
    active
      ? 'bg-[#00d1ff] border-[#00d1ff] text-zinc-950 font-semibold'
      : isLight
      ? 'bg-white/[0.04] border-white/10 text-zinc-200 hover:border-[#00d1ff]/50'
      : 'bg-white/[0.04] border-white/10 text-zinc-200 hover:border-[#00d1ff]/50';

  return (
    <div className={`min-h-[100dvh] w-full py-8 px-4 sm:px-6 ${shell}`}>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#00d1ff] text-zinc-950 font-bold font-bold flex items-center justify-center">
              E
            </div>
            <div>
              <p className="text-sm font-bold leading-none">eduko.ai</p>
              <p className={`text-[11px] mt-0.5 ${muted}`}>Student Onboarding</p>
            </div>
          </div>
          {onBackToLogin && !createdUser && (
            <button
              type="button"
              onClick={onBackToLogin}
              className={`text-xs font-semibold inline-flex items-center gap-1.5 ${muted} hover:text-[#00d1ff]`}
            >
              <ArrowLeft size={14} />
              Back to Sign in
            </button>
          )}
        </div>

        {/* Stepper */}
        <div className={`rounded-2xl border p-4 ${card}`}>
          <div className="flex items-center justify-between gap-2">
            {STEPS.map((s, idx) => {
              const done = step > s.id;
              const active = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        done
                          ? 'bg-emerald-500 text-white'
                          : active
                          ? 'bg-[#00d1ff] text-zinc-950 font-bold'
                          : isLight
                          ? 'bg-[#F0EBE4] text-zinc-400'
                          : 'bg-[#262421] text-[#8E877E]'
                      }`}
                    >
                      {done ? <Check size={14} /> : s.id}
                    </div>
                    <span
                      className={`hidden sm:inline text-xs font-semibold ${
                        active ? '' : muted
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 rounded-full ${
                        step > s.id
                          ? 'bg-emerald-500'
                          : isLight
                          ? 'bg-white/10'
                          : 'bg-white/10'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Notices / Errors */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-medium flex items-center gap-2.5">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-center justify-between gap-2.5">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0" />
              {notice}
            </span>
            {verificationSent && (
              <button
                type="button"
                onClick={() =>
                  resendVerificationEmail()
                    .then(() => setNotice('Verification email resent. Check your inbox.'))
                    .catch((err) => setError(formatAuthError(err)))
                }
                className="underline font-semibold shrink-0"
              >
                Resend
              </button>
            )}
          </div>
        )}

        {/* Main Card */}
        <div className={`rounded-2xl border p-6 sm:p-8 ${card}`}>
          {/* STEP 1 */}
          {step === 1 && (
            <form onSubmit={handleStep1Next} className="space-y-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">Create your Eduko account</h1>
                <p className={`text-sm mt-1 ${muted}`}>
                  Start with your basic details. We’ll personalize your workspace next.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Full name *</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${inputCls}`}
                  />
                </label>
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Mobile number (optional)</span>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${inputCls}`}
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-semibold">
                <span>Email address *</span>
                <div className="relative">
                  <Mail size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm outline-none transition-colors ${inputCls}`}
                  />
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Password *</span>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className={`w-full rounded-xl border px-3.5 pr-10 py-2.5 text-sm outline-none transition-colors ${inputCls}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 ${muted}`}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {password && (
                    <div className="space-y-1 pt-1">
                      <div className="h-1.5 w-full rounded-full bg-zinc-500/20 overflow-hidden">
                        <div
                          className={`h-full transition-all ${pwStrength.color}`}
                          style={{ width: `${pwStrength.score}%` }}
                        />
                      </div>
                      <p className={`text-[11px] font-medium ${muted}`}>
                        Password strength: {pwStrength.label}
                      </p>
                    </div>
                  )}
                </label>

                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Confirm password *</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${inputCls}`}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 font-bold text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {busy && <Loader2 size={16} className="animate-spin" />}
                Create Account & Continue
                <ArrowRight size={16} />
              </button>
            </form>
          )}

          {/* STEP 2 — Dynamic Educational Profile */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <GraduationCap size={20} className="text-[#00d1ff]" />
                  Tell us about your education
                </h2>
                <p className={`text-sm mt-1 ${muted}`}>
                  Only the details relevant to your current stage are shown.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'school', label: 'School' },
                  { id: 'college', label: 'College' },
                  { id: 'competitive', label: 'Exam Prep' },
                  { id: 'professional', label: 'Self / Pro' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEducationLevel(opt.id as any)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${chipClass(
                      educationLevel === opt.id
                    )}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs font-semibold sm:col-span-2">
                  <span>
                    {educationLevel === 'school'
                      ? 'School name'
                      : educationLevel === 'college'
                      ? 'College / Institute name'
                      : 'Institution / Coaching (optional)'}
                  </span>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder={
                      educationLevel === 'school'
                        ? 'e.g. Delhi Public School'
                        : 'e.g. IIT Bombay / St. Xavier’s College'
                    }
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  />
                </label>

                {educationLevel === 'school' && (
                  <>
                    <label className="space-y-1.5 text-xs font-semibold">
                      <span>Class</span>
                      <select
                        value={classLevel}
                        onChange={(e) => setClassLevel(e.target.value)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      >
                        {['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold">
                      <span>Board</span>
                      <select
                        value={board}
                        onChange={(e) => setBoard(e.target.value)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      >
                        {['CBSE', 'ICSE', 'State Board', 'IB', 'IGCSE', 'Other'].map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold sm:col-span-2">
                      <span>Academic stream</span>
                      <select
                        value={stream}
                        onChange={(e) => setStream(e.target.value)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      >
                        {['Science (PCM)', 'Science (PCB)', 'Commerce', 'Humanities / Arts', 'General'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                {educationLevel === 'college' && (
                  <>
                    <label className="space-y-1.5 text-xs font-semibold">
                      <span>University</span>
                      <input
                        type="text"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        placeholder="e.g. Mumbai University"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold">
                      <span>Course / Degree</span>
                      <input
                        type="text"
                        value={course}
                        onChange={(e) => setCourse(e.target.value)}
                        placeholder="e.g. B.Tech / B.Sc / MBBS"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold">
                      <span>Branch / Specialization</span>
                      <input
                        type="text"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        placeholder="e.g. Computer Science"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold">
                      <span>Current semester</span>
                      <select
                        value={semester}
                        onChange={(e) => setSemester(e.target.value)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                          <option key={n} value={`Semester ${n}`}>Semester {n}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                {educationLevel === 'competitive' && (
                  <>
                    <label className="space-y-1.5 text-xs font-semibold">
                      <span>Attempt year</span>
                      <select
                        value={attemptYear}
                        onChange={(e) => setAttemptYear(e.target.value)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      >
                        {['2026', '2027', '2028', '2029'].map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold">
                      <span>Preparation stage</span>
                      <select
                        value={prepStage}
                        onChange={(e) => setPrepStage(e.target.value)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                      >
                        {['Just starting', 'Building fundamentals', 'Practicing PYQs', 'Final revision'].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Academic year</span>
                  <input
                    type="text"
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    placeholder="2026–27"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  />
                </label>
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Study status</span>
                  <select
                    value={studyStatus}
                    onChange={(e) => setStudyStatus(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  >
                    {['Full-time student', 'Drop year aspirant', 'Working & preparing', 'Self-paced learner'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold">Target examinations (select any that apply)</p>
                <div className="flex flex-wrap gap-2">
                  {INDIAN_EXAMS.slice(0, 14).map((exam) => (
                    <button
                      key={exam}
                      type="button"
                      onClick={() => setTargetExams((prev) => toggleInList(prev, exam))}
                      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${chipClass(
                        targetExams.includes(exam)
                      )}`}
                    >
                      {exam}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold ${isLight ? 'border-white/10' : 'border-white/10'}`}
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 font-bold text-xs font-semibold inline-flex items-center gap-2"
                >
                  Continue
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 — Learning Goals */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Target size={20} className="text-[#00d1ff]" />
                  What are you working towards?
                </h2>
                <p className={`text-sm mt-1 ${muted}`}>Select one or more goals to shape your dashboard.</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {GOAL_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setLearningGoals((prev) => toggleInList(prev, g));
                      if (!primaryGoal) setPrimaryGoal(g);
                    }}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${chipClass(
                      learningGoals.includes(g)
                    )}`}
                  >
                    {g}
                  </button>
                ))}
              </div>

              {learningGoals.length > 0 && (
                <label className="block space-y-1.5 text-xs font-semibold">
                  <span>Primary focus right now</span>
                  <select
                    value={primaryGoal || learningGoals[0]}
                    onChange={(e) => setPrimaryGoal(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  >
                    {learningGoals.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </label>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold">Subjects of interest</p>
                <div className="flex flex-wrap gap-2">
                  {SUBJECT_OPTIONS.map((subj) => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setPreferredSubjects((prev) => toggleInList(prev, subj))}
                      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${chipClass(
                        preferredSubjects.includes(subj)
                      )}`}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Topics you struggle with (optional)</span>
                  <input
                    type="text"
                    value={weakSubjectsText}
                    onChange={(e) => setWeakSubjectsText(e.target.value)}
                    placeholder="e.g. Integration, Organic reactions"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  />
                </label>
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Topics to improve next (optional)</span>
                  <input
                    type="text"
                    value={improveTopicsText}
                    onChange={(e) => setImproveTopicsText(e.target.value)}
                    placeholder="e.g. Speed, Essay writing"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  />
                </label>
              </div>

              <div className="flex justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold ${isLight ? 'border-white/10' : 'border-white/10'}`}
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-6 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 font-bold text-xs font-semibold inline-flex items-center gap-2"
                >
                  Continue
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 — Preferences */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <BookOpen size={20} className="text-[#00d1ff]" />
                  How do you prefer to learn?
                </h2>
                <p className={`text-sm mt-1 ${muted}`}>You can adjust these anytime from Account Settings.</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {LEARNING_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLearningStyle((prev) => toggleInList(prev, m))}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${chipClass(
                      learningStyle.includes(m)
                    )}`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Preferred study language</span>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  >
                    {['English', 'Hindi', 'Hinglish', 'Marathi', 'Gujarati', 'Tamil', 'Telugu', 'Bengali'].map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Daily study-time target</span>
                  <select
                    value={dailyStudyTarget}
                    onChange={(e) => setDailyStudyTarget(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  >
                    {['30 minutes', '1 hour', '2 hours', '3 hours', '4+ hours', '6+ hours'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Preferred study schedule</span>
                  <select
                    value={studySchedule}
                    onChange={(e) => setStudySchedule(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  >
                    {['Early morning', 'Afternoon', 'Evening', 'Late night', 'Flexible'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs font-semibold">
                  <span>Difficulty level</span>
                  <select
                    value={difficultyLevel}
                    onChange={(e) => setDifficultyLevel(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  >
                    {['Beginner', 'Intermediate', 'Advanced', 'Exam-ready'].map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs font-semibold sm:col-span-2">
                  <span>Preferred explanation style</span>
                  <select
                    value={explanationStyle}
                    onChange={(e) => setExplanationStyle(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                  >
                    {[
                      'Step-by-step with examples',
                      'Quick exam-focused summaries',
                      'Deep first-principles concepts',
                      'Real-world analogies',
                    ].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold ${isLight ? 'border-white/10' : 'border-white/10'}`}
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="px-6 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 font-bold text-xs font-semibold inline-flex items-center gap-2"
                >
                  Continue
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5 — Profile Completion */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Sparkles size={20} className="text-[#00d1ff]" />
                  Finish setting up your profile
                </h2>
                <p className={`text-sm mt-1 ${muted}`}>
                  Add a photo and short intro, then jump into your personalized Eduko dashboard.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <img
                  src={avatar}
                  alt="Profile preview"
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-[#00d1ff]/40"
                />
                <div className="space-y-2 text-center sm:text-left">
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                    {AVATAR_PRESETS.map((src, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setAvatar(src)}
                        className={`w-9 h-9 rounded-xl overflow-hidden border-2 transition-all ${
                          avatar === src ? 'border-[#00d1ff]' : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={src} alt={`Preset ${i + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00d1ff] cursor-pointer hover:underline">
                    <Upload size={13} />
                    Upload photo (JPG/PNG/WebP ≤ 350 KB)
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      onChange={handleAvatarUpload}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <label className="block space-y-1.5 text-xs font-semibold">
                  <span>Display name</span>
                  <div className="relative">
                    <UserIcon size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm outline-none ${inputCls}`}
                    />
                  </div>
                </label>

                <label className="block space-y-1.5 text-xs font-semibold">
                  <span>Short introduction (optional)</span>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="e.g. Second-year CS student preparing for GATE 2027."
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none resize-none ${inputCls}`}
                  />
                </label>
              </div>

              <div
                className={`rounded-xl border p-4 text-xs space-y-1.5 ${
                  isLight ? 'bg-white/[0.03] border-white/10' : 'bg-white/[0.03] border-white/10'
                }`}
              >
                <p className="font-semibold flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  Ready to personalize your space
                </p>
                <p className={muted}>
                  Stage: <strong className={isLight ? 'text-white' : 'text-white'}>{educationLevel}</strong>
                  {institution ? ` · ${institution}` : ''}
                  {targetExams.length ? ` · Targets: ${targetExams.slice(0, 3).join(', ')}` : ''}
                </p>
                <p className={muted}>
                  Daily goal: <strong className={isLight ? 'text-white' : 'text-white'}>{dailyStudyTarget}</strong> · {preferredLanguage}
                </p>
              </div>

              <div className="flex justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold ${isLight ? 'border-white/10' : 'border-white/10'}`}
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleFinish}
                  className="px-6 py-3 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 font-bold text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {busy && <Loader2 size={16} className="animate-spin" />}
                  Enter My Learning Space
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;
