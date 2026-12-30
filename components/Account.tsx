import React, { useEffect, useMemo, useState } from 'react';
import { User, AppView, AppTheme } from '../types';
import {
  Shield,
  Trophy,
  Target,
  Calendar,
  Edit3,
  Settings,
  Clock,
  Award,
  LogOut,
  LogIn,
  Mail,
  MapPin,
  Building,
  GraduationCap,
  Camera,
  Check,
  X,
  Landmark,
  Sun,
  Moon,
  Flame,
  Lock,
  Crown,
  Gem,
  Brain,
  Rocket,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Trash2,
  KeyRound,
  CreditCard,
  Send,
  Loader2,
  BookOpen,
} from 'lucide-react';
import {
  logoutUser,
  updateUserProfile,
  resendVerificationEmail,
  changeUserPassword,
  deleteUserAccount,
  formatAuthError,
} from '../services/authService';
import {
  listStudyLogs,
  listMockAttempts,
  computeStudyStreak,
} from '../services/studyDataService';
import { INDIAN_EXAMS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';

interface AccountProps {
  user: User;
  onLogout: () => void;
  onNavigate: (view: AppView) => void;
  onUpdateUser: (updatedUser: User) => void;
  appTheme: AppTheme;
  setAppTheme: (theme: AppTheme) => void;
}

interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  category: string;
  unlockText: string;
  Icon: React.FC<{ size?: number; className?: string }>;
  tintBg: string;
  tintBorder: string;
  tintText: string;
}

const ALL_BADGES: BadgeDef[] = [
  {
    id: 'active_warrior',
    name: 'Active Scholar',
    desc: 'Profile initialized and ready on Eduko AI.',
    category: 'Status',
    unlockText: 'Unlocked by default',
    Icon: Shield,
    tintBg: 'bg-cyan-500/12',
    tintBorder: 'border-cyan-400/25',
    tintText: 'text-cyan-300',
  },
  {
    id: 'mock_pioneer',
    name: 'Mock Pioneer',
    desc: 'Completed your first mock exam simulation.',
    category: 'Exams',
    unlockText: 'Complete 1 mock exam',
    Icon: Trophy,
    tintBg: 'bg-amber-500/12',
    tintBorder: 'border-amber-400/25',
    tintText: 'text-amber-300',
  },
  {
    id: 'topper_elixir',
    name: 'Top Scorer',
    desc: 'Scored 80% or higher on a mock examination.',
    category: 'Mastery',
    unlockText: 'Score 80%+ in a mock exam',
    Icon: Crown,
    tintBg: 'bg-yellow-500/12',
    tintBorder: 'border-yellow-400/25',
    tintText: 'text-yellow-300',
  },
  {
    id: 'points_conqueror',
    name: 'XP Milestone',
    desc: 'Reached 4,000 lifetime study XP.',
    category: 'Progress',
    unlockText: 'Earn 4,000 XP',
    Icon: Gem,
    tintBg: 'bg-sky-500/12',
    tintBorder: 'border-sky-400/25',
    tintText: 'text-sky-300',
  },
  {
    id: 'notes_master',
    name: 'Note Maker',
    desc: 'Created a structured set of Smart Notes.',
    category: 'Tools',
    unlockText: 'Generate Smart Notes',
    Icon: Brain,
    tintBg: 'bg-indigo-500/12',
    tintBorder: 'border-indigo-400/25',
    tintText: 'text-indigo-300',
  },
  {
    id: 'time_bender',
    name: 'Time Planner',
    desc: 'Built a personalized study timetable.',
    category: 'Planning',
    unlockText: 'Generate a study schedule',
    Icon: Clock,
    tintBg: 'bg-emerald-500/12',
    tintBorder: 'border-emerald-400/25',
    tintText: 'text-emerald-300',
  },
  {
    id: 'project_architect',
    name: 'Project Builder',
    desc: 'Designed a blueprint in AI Project Builder.',
    category: 'Projects',
    unlockText: 'Create a project blueprint',
    Icon: Rocket,
    tintBg: 'bg-violet-500/12',
    tintBorder: 'border-violet-400/25',
    tintText: 'text-violet-300',
  },
  {
    id: 'counsel_zen',
    name: 'Balanced Mind',
    desc: 'Checked in with the academic counsellor.',
    category: 'Wellbeing',
    unlockText: 'Visit Counselling',
    Icon: Sparkles,
    tintBg: 'bg-rose-500/12',
    tintBorder: 'border-rose-400/25',
    tintText: 'text-rose-300',
  },
];

const AVATAR_PRESETS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=KoWarrior',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=QuantumScholar',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=TopperAstra',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=NeonValkyrie',
];

const THEME_OPTIONS: {
  id: AppTheme;
  label: string;
  desc: string;
  Icon: React.FC<{ size?: number; className?: string }>;
  swatch: string;
  activeClass: string;
}[] = [
  {
    id: 'obsidian',
    label: 'Monochrome Black',
    desc: 'Matte black fine-grain texture',
    Icon: Moon,
    swatch: 'bg-[#111111] text-[#f5f5f5] border-white/20',
    activeClass: 'theme-opt-active bg-white/10 border-white/35 text-white',
  },
  {
    id: 'dark',
    label: 'Midnight Glass',
    desc: 'Deep obsidian with cyan glow',
    Icon: Moon,
    swatch: 'bg-[#090d16] text-cyan-300 border-cyan-400/25',
    activeClass: 'theme-opt-active bg-cyan-500/12 border-cyan-400/40 text-white shadow-sm shadow-cyan-500/10',
  },
  {
    id: 'light',
    label: 'Soft Light',
    desc: 'Bright clean studio surface',
    Icon: Sun,
    swatch: 'bg-[#f8f9fb] text-zinc-800 border-zinc-300',
    activeClass: 'theme-opt-active bg-sky-500/10 border-sky-500/35 text-white',
  },
];

const Account: React.FC<AccountProps> = ({
  user,
  onLogout,
  onNavigate,
  onUpdateUser,
  appTheme,
  setAppTheme,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<User>(user);
  const [selectedBadge, setSelectedBadge] = useState<BadgeDef | null>(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [avatarUrlInput, setAvatarUrlInput] = useState(user.avatar || '');
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Real persisted study metrics
  const [streakDays, setStreakDays] = useState(0);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [attemptsTopped, setAttemptsTopped] = useState(0);
  const [loadingStats, setLoadingStats] = useState(true);

  // Account security & verification state
  const [resendingVerify, setResendingVerify] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const isGuest = user.id === 'guest';

  useEffect(() => {
    setEditData(user);
    setAvatarUrlInput(user.avatar || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    const uid = user.id || 'guest';
    setLoadingStats(true);

    Promise.all([listStudyLogs(uid), listMockAttempts(uid)])
      .then(([logs, attempts]) => {
        if (!active) return;
        setStreakDays(computeStudyStreak(logs));
        const mins = logs.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
        setTotalMinutes(mins);
        setAttemptsCount(attempts.length);
        const topped = attempts.filter(
          (a) => a.total > 0 && a.score / a.total >= 0.8
        ).length;
        setAttemptsTopped(topped);
      })
      .catch((err) => {
        console.warn('Could not load account study stats:', err);
      })
      .finally(() => {
        if (active) setLoadingStats(false);
      });

    return () => {
      active = false;
    };
  }, [user.id]);

  const effectiveMocks = Math.max(user.mockTestsCount || 0, attemptsCount);
  const effectiveTopped = Math.max(user.toppedCount || 0, attemptsTopped);
  const hoursLogged = Math.round((totalMinutes / 60) * 10) / 10;

  const xp = user.points || 0;
  const level = Math.floor(xp / 1000) + 1;
  const xpInLevel = xp % 1000;
  const xpProgress = Math.min(100, Math.round((xpInLevel / 1000) * 100));

  const userBadges = useMemo(() => {
    const list = new Set(user.badges || ['active_warrior']);
    list.add('active_warrior');
    if (xp >= 4000) list.add('points_conqueror');
    if (effectiveMocks >= 1) list.add('mock_pioneer');
    if (effectiveTopped >= 1) list.add('topper_elixir');
    return Array.from(list);
  }, [user.badges, xp, effectiveMocks, effectiveTopped]);

  const stats = [
    {
      label: 'Study Streak',
      value: loadingStats ? '—' : `${streakDays} ${streakDays === 1 ? 'day' : 'days'}`,
      hint: streakDays > 0 ? 'Keep logging daily focus' : 'Log a session to start',
      Icon: Flame,
      iconBg: 'bg-orange-500/12 border-orange-400/20 text-orange-300',
    },
    {
      label: 'Hours Logged',
      value: loadingStats ? '—' : `${hoursLogged}h`,
      hint: `${totalMinutes} min tracked`,
      Icon: Clock,
      iconBg: 'bg-sky-500/12 border-sky-400/20 text-sky-300',
    },
    {
      label: 'Mocks Taken',
      value: loadingStats ? '—' : `${effectiveMocks}`,
      hint: effectiveTopped > 0 ? `${effectiveTopped} scored 80%+` : 'Start a mock exam',
      Icon: GraduationCap,
      iconBg: 'bg-cyan-500/12 border-cyan-400/20 text-cyan-300',
    },
    {
      label: 'Total XP',
      value: xp.toLocaleString(),
      hint: `Level ${level} · ${1000 - xpInLevel} XP to next`,
      Icon: Trophy,
      iconBg: 'bg-amber-500/12 border-amber-400/20 text-amber-300',
    },
  ];

  const handleSave = async () => {
    setStatusBanner(null);
    setIsSaving(true);
    const cleanedUser: User = {
      ...editData,
      name: editData.name.trim() || user.name,
      grade: editData.grade.trim() || user.grade,
      schoolName: (editData.schoolName || '').trim(),
      collegeName: (editData.collegeName || '').trim(),
      city: (editData.city || '').trim(),
      state: (editData.state || '').trim(),
    };
    try {
      if (!isGuest) {
        await updateUserProfile(user.id, {
          name: cleanedUser.name,
          targetExam: cleanedUser.targetExam,
          grade: cleanedUser.grade,
          schoolName: cleanedUser.schoolName || '',
          collegeName: cleanedUser.collegeName || '',
          city: cleanedUser.city || '',
          state: cleanedUser.state || '',
          avatar: cleanedUser.avatar,
          educationLevel: cleanedUser.educationLevel,
          institution: (cleanedUser.institution || '').trim(),
          course: (cleanedUser.course || '').trim(),
          branch: (cleanedUser.branch || '').trim(),
          semester: (cleanedUser.semester || '').trim(),
          primaryGoal: (cleanedUser.primaryGoal || '').trim(),
          dailyStudyTarget: (cleanedUser.dailyStudyTarget || '').trim(),
          preferredLanguage: (cleanedUser.preferredLanguage || '').trim(),
          bio: (cleanedUser.bio || '').trim(),
          phoneNumber: (cleanedUser.phoneNumber || '').trim(),
        });
      }
      onUpdateUser(cleanedUser);
      localStorage.setItem('eduko_user', JSON.stringify(cleanedUser));
      setIsEditing(false);
      setShowAvatarPicker(false);
      setStatusBanner({
        type: 'success',
        text: isGuest ? 'Saved locally on this device.' : 'Profile saved and synced.',
      });
    } catch (error) {
      console.error('Failed to update profile:', error);
      onUpdateUser(cleanedUser);
      localStorage.setItem('eduko_user', JSON.stringify(cleanedUser));
      setIsEditing(false);
      setStatusBanner({
        type: 'error',
        text: 'Could not sync to cloud right now. Changes saved locally.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const applyAvatarUrl = () => {
    const trimmed = avatarUrlInput.trim();
    if (trimmed) {
      setEditData({ ...editData, avatar: trimmed });
      setShowAvatarPicker(false);
    }
  };

  const handleCancelEdit = () => {
    setEditData(user);
    setAvatarUrlInput(user.avatar || '');
    setIsEditing(false);
    setShowAvatarPicker(false);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      onLogout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleResendVerification = async () => {
    setResendingVerify(true);
    setStatusBanner(null);
    try {
      await resendVerificationEmail();
      setStatusBanner({
        type: 'success',
        text: 'Verification email sent. Check your inbox and spam folder.',
      });
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: formatAuthError(err) });
    } finally {
      setResendingVerify(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    if (newPassword.length < 8) {
      setStatusBanner({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setStatusBanner({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setChangingPassword(true);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowPasswordForm(false);
      setStatusBanner({ type: 'success', text: 'Password updated successfully.' });
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: formatAuthError(err) });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setStatusBanner(null);
    try {
      await deleteUserAccount(user.provider === 'google' ? undefined : deletePassword);
      setShowDeleteModal(false);
      onLogout();
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: formatAuthError(err) });
    } finally {
      setDeletingAccount(false);
    }
  };

  const inputClass =
    'w-full bg-white/[0.05] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/15 transition-all';

  return (
    <div className="max-w-5xl mx-auto pb-20 space-y-5 sm:space-y-6">
      {/* Page Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pl-12 lg:pl-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
            Profile & Settings
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Manage your study identity, progress badges, and appearance.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {isEditing ? (
            <>
              <button
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
              >
                <X size={14} /> Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00d1ff] hover:bg-[#33daff] disabled:opacity-60 text-black text-xs font-semibold transition-colors shadow-lg shadow-cyan-500/20 cursor-pointer"
              >
                <Check size={14} /> {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setStatusBanner(null);
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-xs font-medium text-white backdrop-blur-xl transition-colors cursor-pointer"
            >
              <Edit3 size={14} className="text-cyan-300" /> Edit Profile
            </button>
          )}
        </div>
      </div>

      {/* Status Notice */}
      <AnimatePresence>
        {statusBanner && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`px-4 py-3 rounded-2xl border backdrop-blur-xl text-xs sm:text-sm flex items-center justify-between gap-3 ${
              statusBanner.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-200'
                : 'bg-amber-500/10 border-amber-400/25 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {statusBanner.type === 'success' ? (
                <CheckCircle2 size={16} className="text-emerald-300 shrink-0" />
              ) : (
                <AlertCircle size={16} className="text-amber-300 shrink-0" />
              )}
              <span>{statusBanner.text}</span>
            </div>
            <button
              onClick={() => setStatusBanner(null)}
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Profile Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-7 shadow-lg shadow-black/20"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-6">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-white/15 bg-white/[0.06] shadow-xl">
              <img
                src={isEditing ? editData.avatar : user.avatar}
                alt={user.name}
                className="w-full h-full object-cover"
              />
            </div>
            {isEditing ? (
              <button
                type="button"
                onClick={() => setShowAvatarPicker((prev) => !prev)}
                className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-[#0b1220]/90 hover:bg-[#132036] border border-cyan-400/35 text-cyan-300 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
                title="Change profile photo"
                aria-label="Change profile photo"
              >
                <Camera size={15} />
              </button>
            ) : (
              <div
                className="absolute -bottom-1.5 -right-1.5 px-2 py-0.5 rounded-lg bg-[#0b1220]/90 border border-cyan-400/30 text-[10px] font-semibold text-cyan-300 shadow"
                title={`Level ${level}`}
              >
                Lv. {level}
              </div>
            )}
          </div>

          {/* Identity Info */}
          <div className="flex-1 w-full text-center sm:text-left space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                {isEditing ? (
                  <input
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    placeholder="Your name"
                    className="bg-white/[0.06] border border-white/15 rounded-xl px-3.5 py-1.5 text-lg sm:text-xl font-semibold text-white outline-none focus:border-cyan-400/60 max-w-xs mx-auto sm:mx-0"
                  />
                ) : (
                  <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                    {user.name}
                  </h2>
                )}
                <span className="inline-flex items-center self-center sm:self-auto px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-cyan-500/12 text-cyan-300 border border-cyan-400/20">
                  {isGuest ? 'Guest profile' : `Level ${level} scholar`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 inline-flex items-center gap-1.5 justify-center sm:justify-start">
                <Mail size={13} className="text-zinc-500" />
                {user.email}
              </p>
            </div>

            {/* Target Exam & Grade */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto sm:mx-0">
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-left">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/12 border border-cyan-400/20 flex items-center justify-center text-cyan-300 shrink-0">
                  <Target size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-zinc-500">Target exam</p>
                  {isEditing ? (
                    <select
                      value={editData.targetExam}
                      onChange={(e) => setEditData({ ...editData, targetExam: e.target.value })}
                      className="mt-0.5 w-full bg-[#0d1422] border border-white/15 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-cyan-400/60"
                    >
                      {INDIAN_EXAMS.map((exam) => (
                        <option key={exam} value={exam} className="bg-[#0d1422]">
                          {exam}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-sm font-medium text-white truncate">
                      {user.targetExam || 'Not selected'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-left">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/12 border border-emerald-400/20 flex items-center justify-center text-emerald-300 shrink-0">
                  <Calendar size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-zinc-500">Grade / stage</p>
                  {isEditing ? (
                    <input
                      value={editData.grade}
                      onChange={(e) => setEditData({ ...editData, grade: e.target.value })}
                      placeholder="e.g. Class 12"
                      className="mt-0.5 w-full bg-white/[0.06] border border-white/15 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-cyan-400/60"
                    />
                  ) : (
                    <p className="text-sm font-medium text-white truncate">
                      {user.grade || 'Not specified'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* XP Progress Bar */}
            <div className="max-w-xl mx-auto sm:mx-0 pt-1">
              <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1.5">
                <span>Progress to Level {level + 1}</span>
                <span className="tabular-nums text-zinc-300">
                  {xpInLevel} / 1,000 XP
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00d1ff] to-sky-400 transition-all duration-500"
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
            </div>

            {/* Avatar Picker (only during edit) */}
            <AnimatePresence>
              {isEditing && showAvatarPicker && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 p-4 rounded-xl bg-black/40 border border-white/10 space-y-3 text-left">
                    <p className="text-xs font-medium text-zinc-300">
                      Choose a preset or paste an image URL
                    </p>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {AVATAR_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setEditData({ ...editData, avatar: preset });
                            setAvatarUrlInput(preset);
                            setShowAvatarPicker(false);
                          }}
                          className={`w-11 h-11 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                            editData.avatar === preset
                              ? 'border-cyan-400 scale-105'
                              : 'border-white/10 hover:border-white/30'
                          }`}
                        >
                          <img src={preset} alt="Avatar preset" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={avatarUrlInput}
                        onChange={(e) => setAvatarUrlInput(e.target.value)}
                        placeholder="https://example.com/photo.jpg"
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={applyAvatarUrl}
                        className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                      >
                        Apply URL
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.section>

      {/* Real Persisted Study Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((stat) => {
          const StatIcon = stat.Icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-4 sm:p-5 shadow-lg shadow-black/20 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-400 font-medium">{stat.label}</span>
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${stat.iconBg}`}
                >
                  <StatIcon size={15} />
                </div>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-semibold text-white tabular-nums tracking-tight">
                  {stat.value}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{stat.hint}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Left 2/3: Badges + Academic Info */}
        <div className="lg:col-span-2 space-y-5 sm:space-y-6">
          {/* Badges Section */}
          <section className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 shadow-lg shadow-black/20 space-y-5">
            <div className="flex items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Award size={17} className="text-cyan-300" />
                  Achievements
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Tap any badge to view how to unlock it.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-xs font-medium text-cyan-300 tabular-nums shrink-0">
                {userBadges.length} / {ALL_BADGES.length}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ALL_BADGES.map((badge) => {
                const isUnlocked = userBadges.includes(badge.id);
                const isSelected = selectedBadge?.id === badge.id;
                const BadgeIcon = badge.Icon;
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => setSelectedBadge(isSelected ? null : badge)}
                    className={`relative rounded-xl p-3.5 border text-left transition-all cursor-pointer flex flex-col gap-2.5 ${
                      isUnlocked
                        ? `${badge.tintBg} ${badge.tintBorder} hover:brightness-110`
                        : 'bg-white/[0.02] border-white/8 hover:border-white/15 opacity-70'
                    } ${isSelected ? 'ring-2 ring-cyan-400/50' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                          isUnlocked
                            ? `bg-black/25 ${badge.tintBorder} ${badge.tintText}`
                            : 'bg-white/[0.04] border-white/10 text-zinc-500'
                        }`}
                      >
                        <BadgeIcon size={17} />
                      </div>
                      {!isUnlocked && <Lock size={13} className="text-zinc-500" />}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isUnlocked ? 'text-white' : 'text-zinc-400'
                        }`}
                      >
                        {badge.name}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{badge.category}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <AnimatePresence>
              {selectedBadge && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="rounded-xl bg-black/35 border border-white/10 p-4 flex items-start gap-3.5"
                >
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      userBadges.includes(selectedBadge.id)
                        ? `${selectedBadge.tintBg} ${selectedBadge.tintBorder} ${selectedBadge.tintText}`
                        : 'bg-white/[0.04] border-white/10 text-zinc-400'
                    }`}
                  >
                    <selectedBadge.Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-semibold text-white">{selectedBadge.name}</h4>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-400 border border-white/8">
                        {selectedBadge.category}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 mt-1">{selectedBadge.desc}</p>
                    <p
                      className={`text-[11px] font-medium mt-2 inline-flex items-center gap-1 ${
                        userBadges.includes(selectedBadge.id)
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {userBadges.includes(selectedBadge.id) ? (
                        <>
                          <Check size={12} /> Unlocked on your profile
                        </>
                      ) : (
                        <>
                          <Lock size={11} /> How to unlock: {selectedBadge.unlockText}
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBadge(null)}
                    className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
                    aria-label="Close badge details"
                  >
                    <X size={15} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Academic Details */}
          <section className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 shadow-lg shadow-black/20 space-y-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <GraduationCap size={17} className="text-cyan-300" />
              Academic Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Building size={13} className="text-zinc-500" /> School
                </label>
                {isEditing ? (
                  <input
                    value={editData.schoolName || ''}
                    onChange={(e) => setEditData({ ...editData, schoolName: e.target.value })}
                    placeholder="Enter school name"
                    className={inputClass}
                  />
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-sm text-zinc-200">
                    {user.schoolName || <span className="text-zinc-500">Not added</span>}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Landmark size={13} className="text-zinc-500" /> College / University
                </label>
                {isEditing ? (
                  <input
                    value={editData.collegeName || ''}
                    onChange={(e) => setEditData({ ...editData, collegeName: e.target.value })}
                    placeholder="Enter college or university"
                    className={inputClass}
                  />
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-sm text-zinc-200">
                    {user.collegeName || <span className="text-zinc-500">Not added</span>}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <MapPin size={13} className="text-zinc-500" /> City
                </label>
                {isEditing ? (
                  <input
                    value={editData.city || ''}
                    onChange={(e) => setEditData({ ...editData, city: e.target.value })}
                    placeholder="Enter city"
                    className={inputClass}
                  />
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-sm text-zinc-200">
                    {user.city || <span className="text-zinc-500">Not specified</span>}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <MapPin size={13} className="text-zinc-500" /> State
                </label>
                {isEditing ? (
                  <input
                    value={editData.state || ''}
                    onChange={(e) => setEditData({ ...editData, state: e.target.value })}
                    placeholder="Enter state"
                    className={inputClass}
                  />
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-sm text-zinc-200">
                    {user.state || <span className="text-zinc-500">Not specified</span>}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <BookOpen size={13} className="text-zinc-500" /> Education Level
                </label>
                {isEditing ? (
                  <select
                    value={editData.educationLevel || ''}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        educationLevel: (e.target.value || undefined) as User['educationLevel'],
                      })
                    }
                    className={inputClass}
                  >
                    <option value="" className="bg-[#0d1422]">Select level</option>
                    <option value="school" className="bg-[#0d1422]">School Student</option>
                    <option value="college" className="bg-[#0d1422]">College / University</option>
                    <option value="competitive" className="bg-[#0d1422]">Competitive Exam Aspirant</option>
                    <option value="professional" className="bg-[#0d1422]">Working Professional</option>
                  </select>
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-sm text-zinc-200 capitalize">
                    {user.educationLevel || <span className="text-zinc-500">Not specified</span>}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <GraduationCap size={13} className="text-zinc-500" /> Course / Branch & Semester
                </label>
                {isEditing ? (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={editData.course || ''}
                      onChange={(e) => setEditData({ ...editData, course: e.target.value })}
                      placeholder="Course (e.g. B.Tech)"
                      className={inputClass}
                    />
                    <input
                      value={editData.semester || ''}
                      onChange={(e) => setEditData({ ...editData, semester: e.target.value })}
                      placeholder="Sem (e.g. 4)"
                      className={inputClass}
                    />
                  </div>
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-sm text-zinc-200">
                    {user.course || user.semester ? (
                      `${user.course || ''}${user.branch ? ` · ${user.branch}` : ''}${user.semester ? ` · Sem ${user.semester}` : ''}`
                    ) : (
                      <span className="text-zinc-500">Not specified</span>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Target size={13} className="text-zinc-500" /> Primary Learning Goal
                </label>
                {isEditing ? (
                  <input
                    value={editData.primaryGoal || ''}
                    onChange={(e) => setEditData({ ...editData, primaryGoal: e.target.value })}
                    placeholder="e.g. Crack GATE 2027"
                    className={inputClass}
                  />
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-sm text-zinc-200">
                    {user.primaryGoal || <span className="text-zinc-500">Not specified</span>}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Clock size={13} className="text-zinc-500" /> Daily Study Target
                </label>
                {isEditing ? (
                  <select
                    value={editData.dailyStudyTarget || ''}
                    onChange={(e) => setEditData({ ...editData, dailyStudyTarget: e.target.value })}
                    className={inputClass}
                  >
                    <option value="" className="bg-[#0d1422]">Select daily target</option>
                    <option value="1 hour" className="bg-[#0d1422]">1 hour / day</option>
                    <option value="2 hours" className="bg-[#0d1422]">2 hours / day</option>
                    <option value="3–4 hours" className="bg-[#0d1422]">3–4 hours / day</option>
                    <option value="5+ hours" className="bg-[#0d1422]">5+ hours / day</option>
                  </select>
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-sm text-zinc-200">
                    {user.dailyStudyTarget || <span className="text-zinc-500">Not specified</span>}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right 1/3: Membership + Appearance + Account Action */}
        <div className="space-y-5 sm:space-y-6">
          <section className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 shadow-lg shadow-black/20 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Sparkles size={17} className="text-[#00d1ff]" />
                Membership & Billing
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Manage your Eduko plan, usage allowances, invoices, or student verification.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onNavigate(AppView.BILLING_CENTRE)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#00d1ff]/15 hover:bg-[#00d1ff]/25 border border-[#00d1ff]/35 text-[#00d1ff] text-xs font-semibold transition-colors text-left flex items-center justify-between cursor-pointer"
              >
                <span>My Membership & Billing</span>
                <CreditCard size={14} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(AppView.PRICING)}
                className="w-full py-2.5 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs font-semibold transition-colors text-left flex items-center justify-between cursor-pointer"
              >
                <span>Explore Plans & Pricing</span>
                <Crown size={14} className="text-amber-300" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(AppView.CAMPUS_PASS)}
                className="w-full py-2.5 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs font-semibold transition-colors text-left flex items-center justify-between cursor-pointer"
              >
                <span>Eduko Campus Pass (Save ₹600)</span>
                <GraduationCap size={14} className="text-emerald-300" />
              </button>
            </div>
          </section>

          <section className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 shadow-lg shadow-black/20 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Settings size={17} className="text-cyan-300" />
                Appearance
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">Choose your workspace theme.</p>
            </div>

            <div className="space-y-2.5">
              {THEME_OPTIONS.map((option) => {
                const isActive = appTheme === option.id;
                const ThemeIcon = option.Icon;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setAppTheme(option.id)}
                    className={`w-full p-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isActive
                        ? option.activeClass
                        : 'bg-white/[0.02] border-white/8 text-zinc-300 hover:bg-white/[0.05] hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${option.swatch}`}
                      >
                        <ThemeIcon size={15} />
                      </div>
                      <div className="text-left min-w-0">
                        <p className="text-xs font-semibold truncate">{option.label}</p>
                        <p className="text-[11px] text-zinc-500 truncate">{option.desc}</p>
                      </div>
                    </div>
                    {isActive && (
                      <Check size={15} className="theme-opt-check text-cyan-300 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Security & Session Action */}
          <section className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 shadow-lg shadow-black/20 space-y-3.5">
            {isGuest ? (
              <>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  You are using a guest profile stored on this device. Sign in to sync your study streak, notes, and progress across devices.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(AppView.LOGIN)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#00d1ff] hover:bg-[#33daff] text-black text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-cyan-500/20 cursor-pointer"
                >
                  <LogIn size={15} /> Sign In / Create Account
                </button>
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-zinc-400">Account Security</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/[0.06] border border-white/10 text-zinc-300 capitalize">
                      {user.provider === 'google' ? 'Google Sign-In' : 'Email & Password'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 truncate">{user.email}</p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                        user.emailVerified ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {user.emailVerified ? (
                        <>
                          <CheckCircle2 size={12} /> Email verified
                        </>
                      ) : (
                        <>
                          <AlertCircle size={12} /> Email not verified
                        </>
                      )}
                    </span>
                    {!user.emailVerified && (
                      <button
                        type="button"
                        disabled={resendingVerify}
                        onClick={handleResendVerification}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00d1ff] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        <Send size={11} /> {resendingVerify ? 'Sending...' : 'Resend'}
                      </button>
                    )}
                  </div>
                </div>

                {user.provider !== 'google' && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowPasswordForm((prev) => !prev)}
                      className="w-full py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-zinc-200 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <KeyRound size={13} className="text-cyan-300" />
                        Change Password
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {showPasswordForm ? 'Hide' : 'Update'}
                      </span>
                    </button>
                    {showPasswordForm && (
                      <form onSubmit={handlePasswordChange} className="space-y-2 pt-1">
                        <input
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Current password"
                          className={inputClass}
                        />
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New password (min 8 chars)"
                          className={inputClass}
                        />
                        <input
                          type="password"
                          required
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Confirm new password"
                          className={inputClass}
                        />
                        <button
                          type="submit"
                          disabled={changingPassword}
                          className="w-full py-2 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 disabled:opacity-60 text-black text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {changingPassword && <Loader2 size={13} className="animate-spin" />}
                          Save New Password
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-white/10 space-y-2">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-zinc-100 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeletePassword('');
                      setShowDeleteModal(true);
                    }}
                    className="w-full py-2 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/18 border border-red-400/25 text-red-300 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} /> Delete Account
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>

      {/* Delete Account Reauthentication Modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-[300] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowDeleteModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#0c1220] border border-red-400/30 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-semibold text-white">Delete Eduko Account?</h4>
                <p className="text-xs text-zinc-400 mt-1">
                  This permanently deletes your sign-in account and removes local session data. This action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            {user.provider !== 'google' ? (
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">Confirm your password</label>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter current password"
                  className={inputClass}
                />
              </div>
            ) : (
              <p className="text-xs text-zinc-300">
                You will be prompted to confirm with your Google account before deletion.
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                Keep Account
              </button>
              <button
                type="button"
                disabled={deletingAccount || (user.provider !== 'google' && !deletePassword)}
                onClick={handleDeleteAccount}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 disabled:opacity-50 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {deletingAccount && <Loader2 size={13} className="animate-spin" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Account;
