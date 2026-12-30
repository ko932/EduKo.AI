import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  UpdateData,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { AvatarConfig, SavedMoment, User, UserPreference } from '../types';

const ALLOWED_PERSONALITIES = ['Friendly', 'Strict', 'Wise', 'Energetic', 'Funny'] as const;
const ALLOWED_STYLES = ['anime', 'game', 'realistic'] as const;
const ALLOWED_CAMERA_ANGLES = ['close', 'mid', 'wide'] as const;

const EDITABLE_PROFILE_FIELDS: Array<keyof User> = [
  'name',
  'avatar',
  'grade',
  'targetExam',
  'selectedAcademy',
  'points',
  'schoolName',
  'collegeName',
  'recentMarks',
  'city',
  'state',
  'mockTestsCount',
  'toppedCount',
  'badges',
  'phoneNumber',
  'bio',
  'educationLevel',
  'institution',
  'university',
  'board',
  'classLevel',
  'course',
  'branch',
  'stream',
  'semester',
  'academicYear',
  'studyStatus',
  'attemptYear',
  'prepStage',
  'targetExams',
  'learningGoals',
  'primaryGoal',
  'preferredSubjects',
  'weakSubjects',
  'improveTopics',
  'learningStyle',
  'preferredLanguage',
  'dailyStudyTarget',
  'studySchedule',
  'difficultyLevel',
  'explanationStyle',
  'onboardingCompleted',
  'emailVerified',
  'updatedAt',
];

export function formatAuthError(err: any): string {
  const code = String(err?.code || '');
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please double-check and try again.';
    case 'auth/email-already-in-use':
      return 'An Eduko account already exists with this email. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/requires-recent-login':
      return 'For your security, please re-enter your password or sign in again before continuing.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please check your internet and try again.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

export const applySessionPersistence = async (rememberMe: boolean) => {
  try {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
  } catch {
    // Fallback gracefully in restricted iframe contexts
  }
};

export const loginWithGoogle = async (rememberMe = true) => {
  await applySessionPersistence(rememberMe);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const userCredential = await signInWithPopup(auth, provider);
  const firebaseUser = userCredential.user;
  const userPath = `users/${firebaseUser.uid}`;

  try {
    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (userDoc.exists()) {
      const existing = userDoc.data() as User;
      const hydrated: User = {
        ...existing,
        emailVerified: Boolean(firebaseUser.emailVerified),
      };
      localStorage.setItem('eduko_user', JSON.stringify(hydrated));
      return hydrated;
    }
  } catch (err) {
    console.warn('Firestore read fallback during loginWithGoogle:', err);
  }

  const newUser: User = {
    id: firebaseUser.uid,
    name: (firebaseUser.displayName || 'Student').slice(0, 100),
    email: firebaseUser.email || '',
    avatar:
      firebaseUser.photoURL ||
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
    grade: '',
    targetExam: '',
    points: 0,
    joinedDate: new Date().toISOString(),
    provider: 'google',
    emailVerified: Boolean(firebaseUser.emailVerified),
    onboardingCompleted: false,
  };

  try {
    await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
  } catch (err) {
    console.warn('Firestore create fallback during loginWithGoogle:', err, userPath);
  }
  localStorage.setItem('eduko_user', JSON.stringify(newUser));
  return newUser;
};

export const registerUser = async (
  email: string,
  password: string,
  name: string,
  phoneNumber?: string
) => {
  await applySessionPersistence(true);
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const firebaseUser = userCredential.user;

  try {
    await updateProfile(firebaseUser, { displayName: name.slice(0, 100) });
  } catch {}

  // Send email verification right after account creation
  try {
    await sendEmailVerification(firebaseUser);
  } catch (err) {
    console.warn('Could not send email verification immediately:', err);
  }

  const newUser: User = {
    id: firebaseUser.uid,
    name: name.slice(0, 100),
    email,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
    grade: '',
    targetExam: '',
    points: 0,
    joinedDate: new Date().toISOString(),
    provider: 'email',
    phoneNumber: phoneNumber?.trim() || undefined,
    emailVerified: false,
    onboardingCompleted: false,
    updatedAt: new Date().toISOString(),
  };

  const firestorePayload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(newUser)) {
    if (v !== undefined) firestorePayload[k] = v;
  }

  try {
    await setDoc(doc(db, 'users', firebaseUser.uid), firestorePayload);
  } catch (err) {
    console.warn('Firestore write fallback during registration:', err);
  }
  localStorage.setItem('eduko_user', JSON.stringify(newUser));
  return newUser;
};

export const loginUser = async (email: string, password: string, rememberMe = true) => {
  await applySessionPersistence(rememberMe);
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const firebaseUser = userCredential.user;

  try {
    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (userDoc.exists()) {
      const user: User = {
        ...(userDoc.data() as User),
        emailVerified: Boolean(firebaseUser.emailVerified),
      };
      localStorage.setItem('eduko_user', JSON.stringify(user));
      return user;
    }
  } catch (err) {
    console.warn('Firestore read fallback during loginUser:', err);
  }

  const local = localStorage.getItem('eduko_user');
  if (local) {
    try {
      const parsed = JSON.parse(local);
      if (parsed.id === firebaseUser.uid || parsed.email === email) {
        return { ...parsed, emailVerified: Boolean(firebaseUser.emailVerified) } as User;
      }
    } catch {}
  }

  const fallbackUser: User = {
    id: firebaseUser.uid,
    name: firebaseUser.displayName || email.split('@')[0] || 'Student',
    email: firebaseUser.email || email,
    avatar:
      firebaseUser.photoURL ||
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
    grade: '',
    targetExam: '',
    points: 0,
    joinedDate: new Date().toISOString(),
    provider: 'email',
    emailVerified: Boolean(firebaseUser.emailVerified),
  };
  localStorage.setItem('eduko_user', JSON.stringify(fallbackUser));
  return fallbackUser;
};

export const resetPassword = async (email: string) => {
  await sendPasswordResetEmail(auth, email.trim());
};

export const resendVerificationEmail = async () => {
  if (!auth.currentUser) throw new Error('Please sign in first.');
  await sendEmailVerification(auth.currentUser);
};

export const changeUserPassword = async (currentPassword: string, newPassword: string) => {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Please sign in with an email account.');
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
};

export const deleteUserAccount = async (currentPassword?: string) => {
  const user = auth.currentUser;
  if (!user) throw new Error('No active session.');
  const isGoogleOnly = user.providerData.some((p) => p.providerId === 'google.com') &&
    !user.providerData.some((p) => p.providerId === 'password');

  if (isGoogleOnly) {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  } else {
    if (!currentPassword || !user.email) {
      throw new Error('Please confirm your current password to delete your account.');
    }
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
  }
  localStorage.removeItem('eduko_user');
  localStorage.removeItem(`eduko_onboarding_draft_${user.uid}`);
  await deleteUser(user);
};

export const logoutUser = async () => {
  localStorage.removeItem('eduko_user');
  await signOut(auth);
};

export const getUserProfile = async (uid: string) => {
  const path = `users/${uid}`;
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      const user: User = {
        ...(userDoc.data() as User),
        emailVerified: Boolean(auth.currentUser?.emailVerified),
      };
      localStorage.setItem('eduko_user', JSON.stringify(user));
      return user;
    }
  } catch (err) {
    console.warn('Firestore read fallback during getUserProfile:', path, err);
  }

  const local = localStorage.getItem('eduko_user');
  if (local) {
    try {
      const parsed = JSON.parse(local);
      if (parsed.id === uid) return parsed;
    } catch {}
  }
  return null;
};

export const updateUserProfile = async (uid: string, data: Partial<User>) => {
  const sanitized: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };
  for (const key of EDITABLE_PROFILE_FIELDS) {
    if (data[key] !== undefined) {
      sanitized[key] = data[key];
    }
  }

  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, sanitized as UpdateData<DocumentData>);
  } catch (err) {
    console.warn('Firestore update fallback during updateUserProfile:', path, err);
  }

  const local = localStorage.getItem('eduko_user');
  if (local) {
    try {
      const parsed = JSON.parse(local);
      if (parsed.id === uid) {
        const updated = { ...parsed, ...sanitized };
        localStorage.setItem('eduko_user', JSON.stringify(updated));
      }
    } catch {}
  }
};

export const saveOnboardingDraft = (uid: string, draft: Partial<User> & { step?: number }) => {
  try {
    localStorage.setItem(`eduko_onboarding_draft_${uid}`, JSON.stringify(draft));
  } catch {}
};

export const loadOnboardingDraft = (uid: string): (Partial<User> & { step?: number }) | null => {
  try {
    const raw = localStorage.getItem(`eduko_onboarding_draft_${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearOnboardingDraft = (uid: string) => {
  try {
    localStorage.removeItem(`eduko_onboarding_draft_${uid}`);
  } catch {}
};

export const saveUserPreference = async (uid: string, config: AvatarConfig) => {
  const clampedRate = Math.min(2.0, Math.max(0.5, Number(config.speed) || 1.0));
  const personalityId = ALLOWED_PERSONALITIES.includes(config.personality as any)
    ? config.personality
    : 'Friendly';
  const style = ALLOWED_STYLES.includes(config.style) ? config.style : 'anime';
  const cameraAngle = ALLOWED_CAMERA_ANGLES.includes(config.cameraAngle) ? config.cameraAngle : 'mid';
  const environment = config.environment || 'minimal-focus';

  localStorage.setItem(
    `eduko_pref_${uid}`,
    JSON.stringify({
      ownerId: uid,
      speechRate: clampedRate,
      personalityId,
      environment,
      style,
      cameraAngle,
    })
  );

  if (!auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    return;
  }

  const prefRef = doc(db, 'users', uid, 'preferences', 'default');
  const path = `users/${uid}/preferences/default`;
  try {
    const existingSnap = await getDoc(prefRef);
    if (existingSnap.exists()) {
      await updateDoc(prefRef, {
        speechRate: clampedRate,
        personalityId,
        environment,
        style,
        cameraAngle,
      });
    } else {
      await setDoc(prefRef, {
        ownerId: uid,
        speechRate: clampedRate,
        personalityId,
        environment,
        style,
        cameraAngle,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
};

export const getUserPreference = async (uid: string): Promise<UserPreference | null> => {
  if (auth.currentUser && auth.currentUser.uid === uid && auth.currentUser.emailVerified) {
    const path = `users/${uid}/preferences/default`;
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'preferences', 'default'));
      if (snap.exists()) {
        return snap.data() as UserPreference;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  try {
    const raw = localStorage.getItem(`eduko_pref_${uid}`);
    return raw ? (JSON.parse(raw) as UserPreference) : null;
  } catch {
    return null;
  }
};

export const createSavedMoment = async (
  uid: string,
  title: string,
  content: string,
  tutorId?: string
): Promise<SavedMoment> => {
  const cleanTitle = title.trim().slice(0, 140) || 'Saved Explanation';
  const cleanContent = content.trim().slice(0, 4000);
  const momentId = `moment_${Date.now()}`;
  const cleanTutorId = tutorId && /^[a-zA-Z0-9_-]{1,64}$/.test(tutorId) ? tutorId : undefined;

  const localMoment: SavedMoment = {
    id: momentId,
    ownerId: uid,
    title: cleanTitle,
    content: cleanContent,
    ...(cleanTutorId ? { tutorId: cleanTutorId } : {}),
    createdAt: Date.now(),
  };

  try {
    const existingRaw = localStorage.getItem(`eduko_moments_${uid}`);
    const list: SavedMoment[] = existingRaw ? JSON.parse(existingRaw) : [];
    localStorage.setItem(`eduko_moments_${uid}`, JSON.stringify([localMoment, ...list].slice(0, 50)));
  } catch {}

  if (auth.currentUser && auth.currentUser.uid === uid && auth.currentUser.emailVerified && cleanContent) {
    const path = `users/${uid}/savedMoments/${momentId}`;
    try {
      const payload: Record<string, unknown> = {
        ownerId: uid,
        title: cleanTitle,
        content: cleanContent,
        createdAt: serverTimestamp(),
      };
      if (cleanTutorId) payload.tutorId = cleanTutorId;
      await setDoc(doc(db, 'users', uid, 'savedMoments', momentId), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  return localMoment;
};

export const listSavedMoments = async (uid: string): Promise<SavedMoment[]> => {
  if (auth.currentUser && auth.currentUser.uid === uid && auth.currentUser.emailVerified) {
    const path = `users/${uid}/savedMoments`;
    try {
      const q = query(
        collection(db, 'users', uid, 'savedMoments'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(30)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SavedMoment, 'id'>),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  try {
    const existingRaw = localStorage.getItem(`eduko_moments_${uid}`);
    return existingRaw ? (JSON.parse(existingRaw) as SavedMoment[]) : [];
  } catch {
    return [];
  }
};

export const deleteSavedMoment = async (uid: string, momentId: string) => {
  try {
    const existingRaw = localStorage.getItem(`eduko_moments_${uid}`);
    if (existingRaw) {
      const filtered = (JSON.parse(existingRaw) as SavedMoment[]).filter((m) => m.id !== momentId);
      localStorage.setItem(`eduko_moments_${uid}`, JSON.stringify(filtered));
    }
  } catch {}

  if (auth.currentUser && auth.currentUser.uid === uid && auth.currentUser.emailVerified) {
    const path = `users/${uid}/savedMoments/${momentId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'savedMoments', momentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
};

export const subscribeToAuthChanges = (callback: (user: FirebaseUser | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
