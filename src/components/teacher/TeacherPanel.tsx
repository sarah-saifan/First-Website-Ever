import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  fetchTeacherSubmissions,
  FinalQuizSubmissionRecord,
  formatDuration,
  formatSubmissionDate,
  TeacherApiError,
} from '../../data/finalQuizStore';
import { downloadStudentResultsExcel } from '../../utils/exportExcel';
import { ChineseText } from '../ChineseText';

type SortKey = 'fullName' | 'universityId' | 'percentage' | 'completionSeconds' | 'submittedAt';
type SortDir = 'asc' | 'desc';

interface TeacherPanelProps {
  onReturnToSite: () => void;
}

export const TeacherPanel: React.FC<TeacherPanelProps> = ({ onReturnToSite }) => {
  // Server-verified passcode session held strictly in memory (never localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [configSource, setConfigSource] = useState<'env' | 'claimed' | 'unset'>('unset');

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Real Firestore student submissions (loaded via protected server API)
  const [submissions, setSubmissions] = useState<FinalQuizSubmissionRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [dataErrorCode, setDataErrorCode] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [exporting, setExporting] = useState(false);

  // Search & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('submittedAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  // Check server passcode status on mount
  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/teacher/status');
        if (!res.ok) throw new Error('Unable to reach server');
        const json = (await res.json()) as {
          configured?: boolean;
          source?: 'env' | 'claimed' | 'unset';
        };
        if (active) {
          setConfigured(Boolean(json.configured));
          setConfigSource(json.source ?? 'unset');
        }
      } catch {
        if (active) {
          setAuthError('Unable to reach the verification service. Please refresh and try again.');
        }
      } finally {
        if (active) setStatusLoading(false);
      }
    };
    void loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const forceLockExpired = useCallback(() => {
    setSessionToken(null);
    setSessionExpiresAt(null);
    setSubmissions([]);
    setDataError(null);
    setDataErrorCode(null);
    setLastUpdated(null);
    setAuthError('Your teacher session has expired. Please enter the password again.');
  }, []);

  const verifyActiveServerSession = useCallback(
    async (token: string): Promise<boolean> => {
      try {
        const res = await fetch('/api/teacher/session', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          forceLockExpired();
          return false;
        }
        return true;
      } catch {
        return true;
      }
    },
    [forceLockExpired]
  );

  // Automatically lock dashboard when server session TTL expires
  useEffect(() => {
    if (!sessionToken || !sessionExpiresAt) return;
    const remaining = sessionExpiresAt - Date.now();
    if (remaining <= 0) {
      forceLockExpired();
      return;
    }
    const timer = window.setTimeout(() => {
      void verifyActiveServerSession(sessionToken);
    }, remaining + 250);
    return () => window.clearTimeout(timer);
  }, [sessionToken, sessionExpiresAt, forceLockExpired, verifyActiveServerSession]);

  const loadSubmissions = useCallback(async () => {
    if (!sessionToken) return;
    setDataLoading(true);
    setDataError(null);
    setDataErrorCode(null);
    try {
      const rows = await fetchTeacherSubmissions(sessionToken, 500);
      setSubmissions(rows);
      setLastUpdated(new Date());
    } catch (err) {
      if (err instanceof TeacherApiError) {
        if (err.status === 401) {
          forceLockExpired();
          return;
        }
        setDataErrorCode(err.code ?? null);
        setDataError(err.message);
      } else {
        setDataError('Could not load student submissions right now. Click Refresh to try again.');
      }
      setSubmissions([]);
    } finally {
      setDataLoading(false);
    }
  }, [sessionToken, forceLockExpired]);

  useEffect(() => {
    if (sessionToken) {
      void loadSubmissions();
    }
  }, [sessionToken, loadSubmissions]);

  const handleSetupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const pwd = passwordInput.trim();
    if (pwd.length < 4) {
      setAuthError('Please enter a password of at least 4 characters.');
      return;
    }
    if (pwd !== confirmInput.trim()) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/teacher/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pwd }),
      });
      const json = (await res.json()) as { token?: string; expiresAt?: number; error?: string };
      if (!res.ok || !json.token) {
        setAuthError(json.error || 'Could not save teacher password.');
        return;
      }
      setConfigured(true);
      setConfigSource('claimed');
      setSessionToken(json.token);
      setSessionExpiresAt(json.expiresAt ?? null);
      setPasswordInput('');
      setConfirmInput('');
    } catch {
      setAuthError('Connection error during setup. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const pwd = passwordInput.trim();
    if (!pwd) {
      setAuthError('Please enter the teacher password.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/teacher/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pwd }),
      });
      const json = (await res.json()) as { token?: string; expiresAt?: number; error?: string };
      if (!res.ok || !json.token) {
        setAuthError(json.error || 'Incorrect password.');
        return;
      }
      setSessionToken(json.token);
      setSessionExpiresAt(json.expiresAt ?? null);
      setPasswordInput('');
    } catch {
      setAuthError('Connection error while verifying password.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLockPanel = async () => {
    if (sessionToken) {
      try {
        await fetch('/api/teacher/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setSessionToken(null);
    setSessionExpiresAt(null);
    setSubmissions([]);
    setPasswordInput('');
    setAuthError(null);
    setDataError(null);
    setDataErrorCode(null);
    setLastUpdated(null);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(
        key === 'fullName' || key === 'universityId' || key === 'completionSeconds' ? 'asc' : 'desc'
      );
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? submissions.filter(
          (row) =>
            row.fullName.toLowerCase().includes(q) ||
            row.universityId.toLowerCase().includes(q)
        )
      : submissions;

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'fullName':
          cmp = a.fullName.localeCompare(b.fullName);
          break;
        case 'universityId':
          cmp = a.universityId.localeCompare(b.universityId);
          break;
        case 'percentage':
          cmp = a.percentage - b.percentage || a.score - b.score;
          break;
        case 'completionSeconds':
          cmp = a.completionSeconds - b.completionSeconds;
          break;
        case 'submittedAt': {
          const tA = a.submittedAt?.getTime() ?? 0;
          const tB = b.submittedAt?.getTime() ?? 0;
          cmp = tA - tB;
          break;
        }
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [submissions, searchQuery, sortKey, sortDir]);

  const stats = useMemo(() => {
    const total = submissions.length;
    const completed = submissions.filter((r) => r.attemptStatus === 'completed').length;
    if (total === 0) {
      return { total: 0, completed: 0, avgPercent: 0, avgTimeSec: 0 };
    }
    const sumPct = submissions.reduce((acc, r) => acc + r.percentage, 0);
    const sumTime = submissions.reduce((acc, r) => acc + r.completionSeconds, 0);
    return {
      total,
      completed,
      avgPercent: Math.round(sumPct / total),
      avgTimeSec: Math.round(sumTime / total),
    };
  }, [submissions]);

  const handleExportExcel = async () => {
    if (!sessionToken || filteredAndSorted.length === 0) return;
    const stillValid = await verifyActiveServerSession(sessionToken);
    if (!stillValid) return;
    setExporting(true);
    setDataError(null);
    try {
      await downloadStudentResultsExcel(filteredAndSorted);
    } catch {
      setDataError('Could not generate the Excel file. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  // =========================================================================
  // VIEW 1: Dedicated Teacher Access Gate (Password Only)
  // =========================================================================
  if (!sessionToken) {
    return (
      <section
        className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E] px-5 py-12 md:px-10 md:py-16"
        aria-label="Teacher Access"
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 50% at 50% 25%, rgba(213, 163, 74, 0.12) 0%, rgba(16, 32, 30, 0.94) 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-md space-y-6">
          <button
            type="button"
            onClick={onReturnToSite}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5C17B]/40 bg-[#182D2B]/80 px-4 py-2 text-xs font-semibold text-[#FAF4E8] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
            <span>Back to Chinese Journey</span>
          </button>

          <div className="overflow-hidden rounded-3xl border-2 border-[#D5A34A]/65 bg-[#FAF4E8] text-[#29231F] shadow-2xl">
            {/* Lacquer Header Band */}
            <div className="border-b-2 border-[#D5A34A] bg-gradient-to-br from-[#182D2B] via-[#142523] to-[#0D1917] px-7 py-7 text-center text-[#FAF4E8]">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#E5C17B]/80 bg-[#8F2028] shadow-lg">
                <Lock className="h-6 w-6 text-[#E5C17B]" aria-hidden="true" />
              </div>
              <ChineseText
                zh="教师管理"
                pinyin="Jiàoshī guǎnlǐ"
                en="Teacher Access"
                size="lg"
                tone="light"
                align="center"
                zhClassName="text-2xl leading-none"
                pinyinClassName="text-xs text-[#E5C17B] mt-1"
                enClassName="font-display text-sm tracking-[0.08em] text-[#FAF4E8]/90 mt-1"
              />
              <p className="mt-2.5 text-xs leading-relaxed text-[#F1E5CC]/80">
                Private portal for viewing final quiz submissions, university IDs, and Excel exports.
              </p>
            </div>

            <div className="p-7 space-y-5">
              {statusLoading ? (
                <p className="py-6 text-center text-sm font-medium text-[#5A4735]">
                  Checking access status…
                </p>
              ) : !configured ? (
                <form onSubmit={handleSetupPassword} className="space-y-4">
                  <div className="rounded-2xl border border-[#D5A34A]/45 bg-[#F4EAD5] p-3.5 text-xs leading-relaxed text-[#5A4735]">
                    <p className="font-bold text-[#182D2B]">First-Time Teacher Setup</p>
                    <p className="mt-1">
                      Set your Teacher Panel password to unlock the dashboard. For permanent setup across restarts, configure{' '}
                      <code className="rounded bg-black/5 px-1 py-0.5 font-mono text-[11px]">
                        TEACHER_PASSWORD
                      </code>{' '}
                      in Settings → Secrets.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="teacher-setup-password"
                      className="block text-xs font-bold text-[#182D2B]"
                    >
                      Create Teacher Password
                    </label>
                    <div className="relative">
                      <input
                        id="teacher-setup-password"
                        type={showPassword ? 'text' : 'password'}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="Enter password (min. 4 characters)"
                        autoComplete="new-password"
                        className="w-full rounded-xl border-2 border-[#D5A34A]/45 bg-[#FFFDF8] px-4 py-3 pr-11 text-sm text-[#29231F] outline-none transition-colors focus:border-[#8F2028]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A4735] hover:text-[#8F2028]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="teacher-confirm-password"
                      className="block text-xs font-bold text-[#182D2B]"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="teacher-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmInput}
                      onChange={(e) => setConfirmInput(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      className="w-full rounded-xl border-2 border-[#D5A34A]/45 bg-[#FFFDF8] px-4 py-3 text-sm text-[#29231F] outline-none transition-colors focus:border-[#8F2028]"
                    />
                  </div>

                  {authError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-[#8F2028]/35 bg-[#FDF1EC] px-3.5 py-2.5 text-xs font-semibold text-[#8F2028]"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#E5C17B] bg-[#8F2028] px-6 py-3 text-sm font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831] disabled:opacity-60"
                  >
                    <KeyRound className="h-4 w-4 text-[#E5C17B]" />
                    <span>{authBusy ? 'Saving…' : 'Set Password & Enter'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyPassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="teacher-password"
                      className="block text-xs font-bold text-[#182D2B]"
                    >
                      Teacher Password
                    </label>
                    <div className="relative">
                      <input
                        id="teacher-password"
                        type={showPassword ? 'text' : 'password'}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="Enter teacher password"
                        autoComplete="current-password"
                        className="w-full rounded-xl border-2 border-[#D5A34A]/45 bg-[#FFFDF8] px-4 py-3 pr-11 text-sm text-[#29231F] outline-none transition-colors focus:border-[#8F2028]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A4735] hover:text-[#8F2028]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-[#8F2028]/35 bg-[#FDF1EC] px-3.5 py-2.5 text-xs font-semibold text-[#8F2028]"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#E5C17B] bg-[#8F2028] px-6 py-3 text-sm font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#A92831] disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#E5C17B]" />
                    <span>{authBusy ? 'Verifying…' : 'Unlock Teacher Dashboard'}</span>
                  </button>

                  {configSource === 'claimed' && (
                    <p className="text-center text-[11px] text-[#5A4735]/80">
                      Protected for this server session. Set{' '}
                      <code className="font-mono">TEACHER_PASSWORD</code> in Secrets to persist across restarts.
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // VIEW 2: Private Teacher Results Dashboard (Unlocked by Password Session)
  // =========================================================================
  const refreshHint = dataLoading
    ? 'Loading latest submissions from Firestore…'
    : 'Fetch the latest student submissions from Firestore';

  const exportDisabled = dataLoading || exporting || filteredAndSorted.length === 0;
  const exportHint = dataLoading
    ? 'Please wait until student records finish loading.'
    : exporting
    ? 'Generating Excel workbook…'
    : dataError
    ? 'Load student records first before exporting.'
    : submissions.length === 0
    ? 'No submitted student results available to export yet.'
    : filteredAndSorted.length === 0
    ? 'Your current search matches 0 rows. Clear the search box to export.'
    : `Download ${filteredAndSorted.length} student record(s) as .xlsx`;

  return (
    <section
      className="animate-scene-arrive min-h-[calc(100vh-4rem)] w-full bg-[#10201E] px-5 pb-16 pt-8 md:px-10"
      aria-label="Teacher Results Dashboard"
    >
      <div className="mx-auto max-w-[1280px] space-y-6">
        {/* Dashboard Header */}
        <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[#E5C17B]/45 bg-gradient-to-r from-[#182D2B] via-[#132523] to-[#10201E] p-5 shadow-2xl md:flex-row md:items-center md:p-7">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5C17B]/50 bg-[#8F2028]/85 px-3 py-1 text-[11px] font-bold text-[#FAF4E8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#E5C17B]" />
              <span>Private Teacher Portal</span>
            </div>
            <ChineseText
              as="h1"
              zh="成绩管理台"
              pinyin="Chéngjì guǎnlǐ tái"
              en="Student Results Dashboard"
              size="lg"
              tone="light"
              align="left"
              zhClassName="text-2xl md:text-3xl leading-none"
              pinyinClassName="text-xs text-[#E5C17B] mt-1"
              enClassName="font-display text-sm tracking-[0.06em] text-[#FAF4E8]/85 mt-0.5"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exportDisabled}
              title={exportHint}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 border-[#E5C17B] bg-[#2D6A4F] px-4 py-2.5 text-xs font-bold text-[#FAF4E8] shadow-md transition-colors hover:bg-[#3A8463] disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#E5C17B]" />
              <Download className="hidden h-3.5 w-3.5 sm:inline" />
              <span>{exporting ? 'Exporting…' : 'Download Excel'}</span>
            </button>

            <button
              type="button"
              onClick={() => void loadSubmissions()}
              disabled={dataLoading}
              title={refreshHint}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#E5C17B]/45 bg-[#10201E] px-4 py-2.5 text-xs font-semibold text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#182D2B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${dataLoading ? 'animate-spin' : ''}`} />
              <span>{dataLoading ? 'Refreshing…' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={handleLockPanel}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#E5C17B]/45 bg-[#8F2028] px-4 py-2.5 text-xs font-semibold text-[#FAF4E8] transition-colors hover:bg-[#A92831]"
            >
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
              <span>Lock</span>
            </button>

            <button
              type="button"
              onClick={onReturnToSite}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#FAF4E8]/25 bg-[#10201E]/70 px-4 py-2.5 text-xs font-semibold text-[#FAF4E8]/85 transition-colors hover:border-[#E5C17B] hover:text-[#FAF4E8]"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Back to Site</span>
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#D5A34A]/45 bg-[#FAF4E8] p-5 text-[#29231F] shadow-md">
            <div className="flex items-center justify-between text-xs font-bold text-[#8F5B1F]">
              <span>Total Students</span>
              <Users className="h-4 w-4 text-[#8F2028]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#182D2B]">
              {stats.total}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5A4735]">Unique university IDs</p>
          </div>

          <div className="rounded-2xl border border-[#D5A34A]/45 bg-[#FAF4E8] p-5 text-[#29231F] shadow-md">
            <div className="flex items-center justify-between text-xs font-bold text-[#2D6A4F]">
              <span>Completed Quizzes</span>
              <CheckCircle2 className="h-4 w-4 text-[#2D6A4F]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#182D2B]">
              {stats.completed}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5A4735]">One attempt per student</p>
          </div>

          <div className="rounded-2xl border border-[#D5A34A]/45 bg-[#FAF4E8] p-5 text-[#29231F] shadow-md">
            <div className="flex items-center justify-between text-xs font-bold text-[#8F2028]">
              <span>Average Score</span>
              <ShieldCheck className="h-4 w-4 text-[#8F2028]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#182D2B]">
              {stats.total > 0 ? `${stats.avgPercent}%` : '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5A4735]">Across all submitted quizzes</p>
          </div>

          <div className="rounded-2xl border border-[#D5A34A]/45 bg-[#FAF4E8] p-5 text-[#29231F] shadow-md">
            <div className="flex items-center justify-between text-xs font-bold text-[#365D75]">
              <span>Average Time</span>
              <Clock className="h-4 w-4 text-[#365D75]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#182D2B]">
              {stats.total > 0 ? formatDuration(stats.avgTimeSec) : '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5A4735]">Minutes : seconds</p>
          </div>
        </div>

        {/* Results Table Card */}
        <div className="overflow-hidden rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] text-[#29231F] shadow-2xl">
          {/* Toolbar */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#D5A34A]/35 bg-[#F4EAD5]/75 p-5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8F5B1F]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by full name or university ID…"
                className="w-full rounded-xl border border-[#D5A34A]/55 bg-[#FFFDF8] py-2.5 pl-10 pr-4 text-xs font-medium text-[#29231F] outline-none transition-colors focus:border-[#8F2028]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A4735]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2D6A4F]/12 px-3 py-1 font-semibold text-[#1B4332]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Teacher Session Active</span>
              </span>
            </div>
          </div>

          {dataError && (
            <div
              role="alert"
              className="space-y-1.5 border-b border-[#8F2028]/25 bg-[#FDF1EC] px-6 py-4 text-xs text-[#8F2028]"
            >
              <p className="font-bold">{dataError}</p>
              {dataErrorCode === 'service_account_missing' && (
                <p className="leading-relaxed text-[#5A4735]">
                  One-time setup: open Firebase Console → Project Settings → Service accounts → Generate new private key, then paste the JSON into AI Studio <strong>Settings → Secrets</strong> as <code className="rounded bg-black/5 px-1 py-0.5 font-mono text-[11px]">FIREBASE_SERVICE_ACCOUNT</code> and click <strong>Refresh</strong>. This keeps your Firestore security rules strictly locked down.
                </p>
              )}
            </div>
          )}

          {/* Mobile Sort Bar + Card Results (<768px) */}
          <div className="md:hidden">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#D5A34A]/30 bg-[#EFE3C8]/75 px-4 py-2.5 text-[11px]">
              <span className="font-bold text-[#5A4735]">Sort:</span>
              {(
                [
                  ['submittedAt', 'Date'],
                  ['percentage', 'Score'],
                  ['fullName', 'Name'],
                  ['completionSeconds', 'Time'],
                ] as [SortKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleSort(key)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                    sortKey === key
                      ? 'bg-[#182D2B] text-[#E5C17B]'
                      : 'border border-[#D5A34A]/40 bg-[#FFFDF8] text-[#182D2B]'
                  }`}
                >
                  <span>{label}</span>
                  <ArrowUpDown className="h-2.5 w-2.5" />
                </button>
              ))}
            </div>

            {dataLoading ? (
              <p className="px-5 py-10 text-center text-sm text-[#5A4735]">
                Loading student results from cloud database…
              </p>
            ) : filteredAndSorted.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="font-display text-base font-bold text-[#182D2B]">
                  {dataError
                    ? 'Cloud database connection needed.'
                    : searchQuery.trim()
                    ? 'No matching student records found.'
                    : 'No student submissions yet.'}
                </p>
                <p className="mt-1 text-xs text-[#5A4735]">
                  {dataError
                    ? 'Once resolved, click Refresh to load student records.'
                    : searchQuery.trim()
                    ? 'Try a different student name or university ID.'
                    : 'Submitted final quiz results from student devices will appear here automatically.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#D5A34A]/25">
                {filteredAndSorted.map((row, idx) => (
                  <div
                    key={row.universityId}
                    className={`space-y-2 p-4 ${
                      idx % 2 === 1 ? 'bg-[#F8F2E6]/70' : 'bg-[#FFFDF8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#182D2B]">
                          <span className="mr-1.5 text-xs tabular-nums text-[#8F5B1F]">
                            #{idx + 1}
                          </span>
                          {row.fullName}
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-semibold text-[#5A4735]">
                          ID: {row.universityId}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#2D6A4F]/15 px-2.5 py-1 text-[10px] font-bold text-[#1B4332]">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Completed</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#182D2B]/10 px-2.5 py-0.5 font-bold tabular-nums text-[#182D2B]">
                        <span>
                          {row.score}/{row.maxScore}
                        </span>
                        <span className="text-[#8F2028]">({row.percentage}%)</span>
                      </span>
                      <span className="font-semibold tabular-nums text-[#365D75]">
                        Time: {formatDuration(row.completionSeconds)}
                      </span>
                      <span className="text-[11px] text-[#5A4735]">
                        {formatSubmissionDate(row.submittedAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Results Table (Tablet/Desktop md+) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#D5A34A] bg-[#182D2B] text-xs font-bold tracking-[0.04em] text-[#FAF4E8]">
                  <th className="px-4 py-3.5 text-center">#</th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('fullName')}
                      className="inline-flex items-center gap-1.5 hover:text-[#E5C17B]"
                    >
                      <span>Student Full Name</span>
                      <ArrowUpDown className="h-3 w-3 opacity-80" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('universityId')}
                      className="inline-flex items-center gap-1.5 hover:text-[#E5C17B]"
                    >
                      <span>University Student ID</span>
                      <ArrowUpDown className="h-3 w-3 opacity-80" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => toggleSort('percentage')}
                      className="inline-flex items-center gap-1.5 hover:text-[#E5C17B]"
                    >
                      <span>Quiz Score</span>
                      <ArrowUpDown className="h-3 w-3 opacity-80" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => toggleSort('completionSeconds')}
                      className="inline-flex items-center gap-1.5 hover:text-[#E5C17B]"
                    >
                      <span>Completion Time</span>
                      <ArrowUpDown className="h-3 w-3 opacity-80" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('submittedAt')}
                      className="inline-flex items-center gap-1.5 hover:text-[#E5C17B]"
                    >
                      <span>Submission Date</span>
                      <ArrowUpDown className="h-3 w-3 opacity-80" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center">Attempt Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5A34A]/25">
                {dataLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-sm text-[#5A4735]">
                      Loading student results from cloud database…
                    </td>
                  </tr>
                ) : filteredAndSorted.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-14 text-center">
                      <p className="font-display text-base font-bold text-[#182D2B]">
                        {dataError
                          ? 'Cloud database connection needed.'
                          : searchQuery.trim()
                          ? 'No matching student records found.'
                          : 'No student submissions yet.'}
                      </p>
                      <p className="mt-1 text-xs text-[#5A4735]">
                        {dataError
                          ? 'Once resolved, click Refresh to load student records.'
                          : searchQuery.trim()
                          ? 'Try a different student name or university ID.'
                          : 'Submitted final quiz results from student devices will appear here automatically.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredAndSorted.map((row, idx) => (
                    <tr
                      key={row.universityId}
                      className={idx % 2 === 1 ? 'bg-[#F8F2E6]/70' : 'bg-[#FFFDF8]'}
                    >
                      <td className="px-4 py-3.5 text-center text-xs font-bold tabular-nums text-[#8F5B1F]">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#182D2B]">
                        {row.fullName}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#5A4735]">
                        {row.universityId}
                      </td>
                      <td className="px-4 py-3.5 text-center tabular-nums">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#182D2B]/10 px-3 py-1 text-xs font-bold text-[#182D2B]">
                          <span>
                            {row.score}/{row.maxScore}
                          </span>
                          <span className="text-[#8F2028]">({row.percentage}%)</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-semibold tabular-nums text-[#365D75]">
                        {formatDuration(row.completionSeconds)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5A4735]">
                        {formatSubmissionDate(row.submittedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#2D6A4F]/15 px-3 py-1 text-[11px] font-bold text-[#1B4332]">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Completed</span>
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D5A34A]/35 bg-[#F4EAD5]/60 px-5 py-3 text-[11px] text-[#5A4735]">
            <span>
              Showing <strong className="tabular-nums">{filteredAndSorted.length}</strong> of{' '}
              <strong className="tabular-nums">{submissions.length}</strong> student submissions.
              University IDs are never shown on the public leaderboard.
            </span>
            {lastUpdated && <span>Updated {lastUpdated.toLocaleTimeString()}</span>}
          </div>
        </div>
      </div>
    </section>
  );
};
