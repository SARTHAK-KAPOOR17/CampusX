// client/src/pages/ProfilePage.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Save,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  GraduationCap,
  Lock,
  User,
  Shield,
  Mail,
  Key,
  Loader2,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import { usersApi, authApi, resolveAssetUrl } from '../services/api';
import { useAuthStore } from '../store';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SmartImage } from '../components/SmartImage';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5MB

export const ProfilePage = () => {
  const { user, accessToken, setAuth } = useAuthStore();

  const [name, setName] = useState(user?.name || '');
  const [course, setCourse] = useState(user?.course || '');
  const [branch, setBranch] = useState(user?.branch || '');
  const [year, setYear] = useState(user?.year ? String(user.year) : '');
  const [bio, setBio] = useState(user?.bio || '');

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [avatarError, setAvatarError] = useState('');
  const [avatarLoading, setAvatarLoading] = useState(false);

  const [formError, setFormError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [settingPassword, setSettingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    usersApi
      .getMyProfile()
      .then((res) => {
        if (!active || !res?.data?.user) return;
        const p = res.data.user;
        setAuth({ user: p, accessToken });
        setName(p.name || '');
        setCourse(p.course || '');
        setBranch(p.branch || '');
        setYear(p.year ? String(p.year) : '');
        setBio(p.bio || '');
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [accessToken, setAuth]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    setAvatarError('');
    setSaveMessage('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setAvatarError('Only JPEG, PNG, and WebP images are allowed.');
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Image size must be 5MB or smaller.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleAvatarUpload = async () => {
    if (!selectedFile) return;
    setAvatarError('');
    setSaveMessage('');
    setAvatarLoading(true);

    try {
      const formData = new FormData();
      formData.append('avatar', selectedFile);
      const res = await usersApi.uploadAvatar(formData);
      if (res?.data?.user) {
        setAuth({ user: res.data.user, accessToken });
      }
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setSaveMessage('Avatar updated successfully!');
    } catch (err) {
      setAvatarError(err.message || 'Failed to upload avatar.');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaveMessage('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError('Name must be between 2 and 80 characters.');
      return;
    }
    if (year !== '' && (Number(year) < 1 || Number(year) > 6 || !Number.isInteger(Number(year)))) {
      setFormError('Academic year must be between 1 and 6.');
      return;
    }
    if (bio.length > 300) {
      setFormError('Bio must be at most 300 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await usersApi.updateMyProfile({
        name: trimmedName,
        course: course.trim() || null,
        branch: branch.trim() || null,
        year: year === '' ? null : Number(year),
        bio: bio.trim() || null,
      });
      if (res?.data?.user) {
        setAuth({ user: res.data.user, accessToken });
        setBio(res.data.user.bio || '');
      }
      setSaveMessage('Profile updated successfully!');
    } catch (err) {
      setFormError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const refreshProfileAvatar = async () => {
    try {
      const res = await usersApi.getMyProfile();
      if (res?.data?.user) {
        setAuth({ user: res.data.user, accessToken });
      }
    } catch {
      // Ignore silent refresh error
    }
  };

  const handleSetPassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters long.');
      return;
    }
    if (
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^A-Za-z0-9]/.test(newPassword)
    ) {
      setPasswordError('Password must contain uppercase, lowercase, number, and special character.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setSettingPassword(true);
    try {
      await authApi.setPassword({ password: newPassword });
      setAuth({ user: { ...user, hasPassword: true }, accessToken });
      setPasswordSuccess('Password set successfully! You can now log in with email and password.');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setPasswordError(err.message || 'Failed to set password.');
    } finally {
      setSettingPassword(false);
    }
  };

  const currentAvatarUrl = previewUrl || resolveAssetUrl(user?.profilePictureUrl);

  // Compute profile completeness

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-6 sm:p-8 shadow-xl space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-cx-border/60">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-cx-text">Your Profile</h1>
              {user?.isVerifiedStudent && <VerifiedBadge compact />}
              {user?.authProvider === 'GOOGLE' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/25 text-xs font-semibold">
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  Signed in with Google
                </span>
              )}
            </div>
            <p className="text-sm text-cx-text-muted mt-1">
              Manage your campus identity and public marketplace profile
            </p>
          </div>

          {user?.id && (
            <Link
              to={`/users/${user.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cx-border/70 hover:bg-cx-border text-xs sm:text-sm font-medium text-cx-text border border-cx-border transition self-start"
            >
              <ExternalLink className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              View Public Profile
            </Link>
          )}
        </div>

        {/* Profile Completeness & Verification Status */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Avatar Uploader */}
          <div className="lg:col-span-1">
            <div className="bg-cx-surface/60 border border-cx-border/60 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-semibold text-cx-text">Profile Picture</h2>

              <div className="flex flex-col items-center gap-4">
                <div className="relative shrink-0">
                  {currentAvatarUrl ? (
                    <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-cx-border shadow-lg">
                      <SmartImage
                        src={currentAvatarUrl}
                        alt={user?.name || 'Profile avatar'}
                        loading="eager"
                        className="w-24 h-24 object-cover"
                        onUrlExpired={previewUrl ? null : refreshProfileAvatar}
                      />
                    </div>
                  ) : (
                    <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-3xl">
                      {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  )}

                  {selectedFile && (
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 border-2 border-cx-border flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4 text-cx-text" />
                    </div>
                  )}
                </div>

                <div className="text-center space-y-1 w-full">
                  <p className="text-xs text-cx-text-muted">
                    JPEG, PNG, or WebP up to 5MB. Verified by file signature and EXIF-stripped.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cx-surface-raised hover:bg-cx-border text-xs font-medium text-cx-text border border-cx-border transition w-full sm:w-auto">
                      <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>Choose Image</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                        className="hidden"
                        disabled={avatarLoading}
                      />
                    </label>

                    {selectedFile && (
                      <button
                        type="button"
                        onClick={handleAvatarUpload}
                        disabled={avatarLoading}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-semibold text-white transition w-full sm:w-auto"
                      >
                        {avatarLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin mr-1" />
                            Uploading...
                          </>
                        ) : (
                          'Upload Avatar'
                        )}
                      </button>
                    )}
                  </div>

                  {avatarError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center justify-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {avatarError}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Verification Status Card */}
            <div className="mt-4 bg-cx-surface/60 border border-cx-border/60 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-semibold text-cx-text flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Verification Status
              </h2>

              {user?.isVerifiedStudent ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                      <UserCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-medium text-emerald-700 dark:text-emerald-300">Verified Student</p>
                      <p className="text-xs text-cx-text-muted">{user.collegeEmail}</p>
                    </div>
                  </div>
                  <p className="text-xs text-cx-text-muted">
                    Your university email has been verified. You can create listings and access all marketplace features.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                      <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <p className="font-medium text-amber-700 dark:text-amber-300">Not Verified</p>
                      <p className="text-xs text-cx-text-muted">Verify your university email to unlock selling</p>
                    </div>
                  </div>
                  <p className="text-xs text-cx-text-muted">
                    Student verification is required to create listings and access campus chat features.
                  </p>
                  <Link
                    to="/verify"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition w-full text-center"
                  >
                    Verify Now
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Right: Profile Form & Settings */}
          <div className="lg:col-span-2 space-y-6">
            {/* Feedback Banners */}
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            {saveMessage && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span>{saveMessage}</span>
              </div>
            )}

            {/* Personal & Academic Info */}
            <form onSubmit={handleSaveProfile} className="space-y-6" noValidate>
              <div className="bg-cx-surface/60 border border-cx-border/60 rounded-2xl p-6 space-y-6">
                <h2 className="text-sm font-semibold text-cx-text flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Personal Information
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="profile-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-cx-surface-raised/70 border border-cx-border text-cx-text text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-course"
                      className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                    >
                      Course / Degree
                    </label>
                    <div className="relative">
                      <GraduationCap className="w-4 h-4 text-cx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="profile-course"
                        type="text"
                        value={course}
                        onChange={(e) => setCourse(e.target.value)}
                        placeholder="e.g., B.Tech, M.S., MBA"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cx-surface-raised/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-branch"
                      className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                    >
                      Branch / Major
                    </label>
                    <div className="relative">
                      <BookOpen className="w-4 h-4 text-cx-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="profile-branch"
                        type="text"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        placeholder="e.g., Computer Science"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cx-surface-raised/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-year"
                      className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                    >
                      Academic Year (1–6)
                    </label>
                    <select
                      id="profile-year"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-cx-surface-raised/70 border border-cx-border text-cx-text text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Not specified</option>
                      {[1, 2, 3, 4, 5, 6].map((y) => (
                        <option key={y} value={String(y)}>
                          Year {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="profile-bio"
                      className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted"
                    >
                      Bio
                    </label>
                    <span
                      className={`text-xs font-mono ${
                        bio.length > 300 ? 'text-rose-600 dark:text-rose-400' : 'text-cx-text-muted'
                      }`}
                    >
                      {bio.length}/300
                    </span>
                  </div>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    maxLength={300}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell fellow students what you study or trade on campus..."
                    className="w-full px-4 py-2.5 rounded-xl bg-cx-surface-raised/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm transition shadow-lg shadow-blue-600/20 w-full sm:w-auto"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>

            {/* Sign-in Method & Security */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Sign-in Method */}
              <div className="bg-cx-surface/60 border border-cx-border/60 rounded-2xl p-6 space-y-4">
                <h2 className="text-sm font-semibold text-cx-text flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Sign-in Method
                </h2>

                {user?.authProvider === 'GOOGLE' ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-cx-surface-raised/70 border border-cx-border">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                          <svg className="w-5 h-5" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                          </svg>
                        </div>
                        <div>
                          <p className="font-medium text-cx-text">Google Account</p>
                          <p className="text-xs text-cx-text-muted">{user.email}</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-medium">Active</span>
                    </div>

                    {!user?.hasPassword && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                        <p className="text-xs text-amber-700 dark:text-amber-300">
                          <strong>No password set.</strong> Add a password to also log in with your email address.
                        </p>
                        <button
                          type="button"
                          onClick={() => document.getElementById('new-password')?.focus()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition"
                        >
                          <Key className="w-3.5 h-3.5" />
                          Set a Password
                        </button>
                      </div>
                    )}

                    {user?.hasPassword && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                        <p className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Password authentication enabled
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-cx-surface-raised/70 border border-cx-border">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                          <Mail className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div>
                          <p className="font-medium text-cx-text">Email & Password</p>
                          <p className="text-xs text-cx-text-muted">{user.email}</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-medium">Active</span>
                    </div>
                  </div>
                )}

                {/* Set Password Form (for Google users without password) */}
                {!user?.hasPassword && user?.authProvider === 'GOOGLE' && (
                  <div id="set-password-form" className="mt-4 pt-4 border-t border-cx-border/60 space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Set a New Password</h3>

                    {passwordSuccess && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{passwordSuccess}</span>
                      </div>
                    )}

                    {passwordError && (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                        <span>{passwordError}</span>
                      </div>
                    )}

                    <form onSubmit={handleSetPassword} className="space-y-4 max-w-md">
                      <div>
                        <label
                          htmlFor="new-password"
                          className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                        >
                          New Password
                        </label>
                        <input
                          id="new-password"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="At least 8 chars, 1 uppercase, 1 symbol"
                          className="w-full px-4 py-2.5 rounded-xl bg-cx-surface-raised/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="confirm-new-password"
                          className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                        >
                          Confirm Password
                        </label>
                        <input
                          id="confirm-new-password"
                          type="password"
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Re-enter your password"
                          className="w-full px-4 py-2.5 rounded-xl bg-cx-surface-raised/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={settingPassword}
                        className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm transition shadow-lg shadow-blue-600/20 w-full"
                      >
                        {settingPassword ? 'Setting password...' : 'Set Password'}
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* Security */}
              <div className="bg-cx-surface/60 border border-cx-border/60 rounded-2xl p-6 space-y-4">
                <h2 className="text-sm font-semibold text-cx-text flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  Security
                </h2>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-cx-surface-raised/70 border border-cx-border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-cx-border/50 flex items-center justify-center">
                        <Shield className="w-5 h-5 text-cx-text-muted" />
                      </div>
                      <div>
                        <p className="font-medium text-cx-text">Session Management</p>
                        <p className="text-xs text-cx-text-muted">Log out of all other devices</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const { logoutAll } = await import('../store/authStore');
                        await logoutAll();
                        window.location.href = '/login';
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-700 dark:text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold transition"
                    >
                      Log Out All Devices
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-cx-surface-raised/70 border border-cx-border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-cx-border/50 flex items-center justify-center">
                        <Key className="w-5 h-5 text-cx-text-muted" />
                      </div>
                      <div>
                        <p className="font-medium text-cx-text">Two-Factor Authentication</p>
                        <p className="text-xs text-cx-text-muted">Coming soon</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-cx-border text-cx-text-muted text-xs font-medium">Unavailable</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;