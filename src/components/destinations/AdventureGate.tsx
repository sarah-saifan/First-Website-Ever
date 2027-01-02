import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  Trophy,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { LessonCompletionSummary } from '../../data/adventureState';
import { ASSETS } from '../../data/curriculum';
import { MainDestinationId } from '../../data/destinations';
import {
  fetchFinalQuizQuestions,
  fetchPublicLeaderboard,
  FinalQuizPublicEntry,
  formatDuration,
  formatSubmissionDate,
  PublicQuizQuestion,
  startFinalQuizAttempt,
  submitFinalQuizResult,
  validateStudentIdentity,
} from '../../data/finalQuizStore';
import { playChime, speakMandarin } from '../../utils/audio';
import { getResponsiveWebpSrcSet, handleImageLoadError } from '../../utils/imageAssets';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';

interface AdventureGateProps {
  muted: boolean;
  examUnlocked: boolean;
  l5Summary: LessonCompletionSummary;
  l6Summary: LessonCompletionSummary;
  onReturnToCity: () => void;
  onNavigateDestination: (id: MainDestinationId) => void;
}

type QuizPhase = 'overview' | 'playing' | 'submitting' | 'submitted';

export const AdventureGate: React.FC<AdventureGateProps> = ({
  muted,
  examUnlocked,
  l5Summary,
  l6Summary,
  onReturnToCity,
  onNavigateDestination,
}) => {
  // Loaded exclusively from GET /api/quiz/questions (zero answer keys in client bundle)
  const [questions, setQuestions] = useState<PublicQuizQuestion[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  const [phase, setPhase] = useState<QuizPhase>('overview');
  const [fullName, setFullName] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const attemptTokenRef = useRef<string | null>(null);

  const [submitMessage, setSubmitMessage] = useState<{
    kind: 'success' | 'duplicate' | 'error';
    text: string;
    score?: number;
    maxScore?: number;
    percentage?: number;
    timeSec?: number;
  } | null>(null);

  // Public PII-free leaderboard (strictly ZERO university IDs)
  const [leaderboard, setLeaderboard] = useState<FinalQuizPublicEntry[]>([]);
  const [lbLoading, setLbLoading] = useState(true);
  const [lbError, setLbError] = useState<string | null>(null);

  const loadQuestions = async () => {
    setQuestionsLoading(true);
    setQuestionsError(null);
    try {
      const data = await fetchFinalQuizQuestions();
      setQuestions(data);
    } catch {
      setQuestions([]);
      setQuestionsError('Could not load Final Quiz questions right now. Please try refreshing.');
    } finally {
      setQuestionsLoading(false);
    }
  };

  const loadLeaderboard = async () => {
    setLbLoading(true);
    setLbError(null);
    try {
      const rows = await fetchPublicLeaderboard(100);
      setLeaderboard(rows);
    } catch {
      setLeaderboard([]);
      setLbError('Unable to load leaderboard right now. Please try refreshing.');
    } finally {
      setLbLoading(false);
    }
  };

  useEffect(() => {
    void loadQuestions();
    void loadLeaderboard();
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      if (startTimeRef.current !== null) {
        setElapsedSec(Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000)));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const handleStartQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examUnlocked) {
      setFormError('Complete Lessons 5 and 6 in Chinese Academy before starting the Final Quiz.');
      return;
    }
    if (questions.length === 0) {
      setFormError('Quiz questions are still loading. Please try again in a moment.');
      return;
    }
    setFormError(null);
    const check = validateStudentIdentity(fullName, universityId);
    if (!check.valid) {
      setFormError(check.error || 'Please check your name and university student ID.');
      return;
    }

    setStarting(true);
    const started = await startFinalQuizAttempt({ fullName, universityId });
    setStarting(false);

    if (!started.ok) {
      setFormError(started.message);
      return;
    }

    playChime('enter', muted);
    attemptTokenRef.current = started.attemptToken;
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSec(0);
    setSubmitMessage(null);
    startTimeRef.current = Date.now();
    setPhase('playing');
  };

  const handleSelectOption = (questionId: string, optionId: string) => {
    playChime('select', muted);
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmitQuiz = async () => {
    const attemptToken = attemptTokenRef.current;
    if (!attemptToken) {
      playChime('wrong', muted);
      setSubmitMessage({
        kind: 'error',
        text: 'Your quiz session expired. Please start the Final Quiz again.',
      });
      setPhase('submitted');
      return;
    }

    setPhase('submitting');
    const result = await submitFinalQuizResult({
      attemptToken,
      fullName,
      universityId,
      answers,
    });

    if (result.ok) {
      playChime('seal', muted);
      attemptTokenRef.current = null;
      setSubmitMessage({
        kind: 'success',
        text: 'Your final quiz result has been graded and recorded securely. Thank you for completing your journey!',
        score: result.result.score,
        maxScore: result.result.maxScore,
        percentage: result.result.percentage,
        timeSec: result.result.completionSeconds,
      });
      void loadLeaderboard();
    } else if (result.code === 'duplicate') {
      playChime('wrong', muted);
      attemptTokenRef.current = null;
      setSubmitMessage({
        kind: 'duplicate',
        text: result.message,
      });
    } else {
      playChime('wrong', muted);
      setSubmitMessage({
        kind: 'error',
        text: result.message,
      });
    }
    setPhase('submitted');
  };

  const currentQuestion = questions[currentIdx];
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const displayQuestionCount = questions.length > 0 ? questions.length : 10;

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E]"
      aria-label="Adventure Gate — Final Quiz"
    >
      {/* Atmospheric background */}
      <div className="absolute inset-0 bg-[#10201E]">
        <img
          src={ASSETS.heroGate}
          srcSet={getResponsiveWebpSrcSet(ASSETS.heroGate)}
          sizes="100vw"
          alt="Traditional Chinese city gate lit by lanterns at dusk"
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={handleImageLoadError}
          className="h-full w-full object-cover object-center opacity-42"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 32, 30, 0.72) 0%, rgba(16, 32, 30, 0.88) 55%, rgba(10, 20, 19, 0.97) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      <AtmosphereOverlay intensity="subtle" />

      <div className="relative z-10 mx-auto max-w-[1140px] space-y-8 px-5 pb-16 pt-7 md:px-10 md:pt-10">
        <LocationBreadcrumb
          currentZh="冒险之门"
          currentPinyin="Màoxiǎn zhī Mén"
          currentEn="Adventure Gate · Final Quiz"
          onReturnToCity={onReturnToCity}
        />

        {/* Hero Title */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#E5C17B]/75 bg-[#8F2028] shadow-xl">
            <ChineseText
              zh="考"
              pinyin="kǎo"
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-3xl leading-none"
              pinyinClassName="text-[10px] text-[#E5C17B] mt-0.5"
            />
          </div>
          <ChineseText
            as="h1"
            zh="结业大考"
            pinyin="Jiéyè dàkǎo"
            en="Final Quiz — Lessons 5 & 6"
            size="xl"
            tone="light"
            align="center"
            zhClassName="text-3xl md:text-5xl leading-none"
            pinyinClassName="text-sm md:text-base text-[#E5C17B] mt-1.5"
            enClassName="font-display text-sm md:text-lg tracking-[0.1em] text-[#FAF4E8]/90 mt-1"
          />
          <p className="mt-3 max-w-xl text-xs leading-relaxed text-[#F1E5CC]/85 md:text-sm">
            Complete {displayQuestionCount} curriculum questions covering dates, food, shopping, and phone numbers. One attempt per authorized university student ID is allowed.
          </p>
        </div>

        {/* LOCKED PREREQUISITE GATE */}
        {!examUnlocked && phase === 'overview' && (
          <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border-2 border-[#D5A34A]/60 bg-[#FAF4E8] p-6 text-[#29231F] shadow-2xl md:p-8">
            <div className="flex flex-wrap items-start gap-4 border-b border-[#D5A34A]/30 pb-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#182D2B] text-[#E5C17B]">
                <Lock className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-[#182D2B]">
                  Complete Lessons 5 &amp; 6 to Unlock the Final Quiz
                </h2>
                <p className="text-xs leading-relaxed text-[#5A4735] md:text-sm">
                  Finish every required stage in both Lesson 5 and Lesson 6 inside Chinese Academy before checking in for the Final Quiz.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {[
                {
                  title: 'Lesson 5 — Dates & Food',
                  summary: l5Summary,
                  items: [
                    { label: `Vocabulary (${l5Summary.vocabMastered}/${l5Summary.vocabRequired} required)`, done: l5Summary.vocabDone },
                    { label: 'Dialogue Practice', done: l5Summary.dialogueDone },
                    { label: 'Grammar Study', done: l5Summary.grammarDone },
                    { label: `Practice Games (${l5Summary.gameStats.gamesWithStars}/2 with stars)`, done: l5Summary.practiceDone },
                  ],
                },
                {
                  title: 'Lesson 6 — Shopping & Phone Numbers',
                  summary: l6Summary,
                  items: [
                    { label: `Vocabulary (${l6Summary.vocabMastered}/${l6Summary.vocabRequired} required)`, done: l6Summary.vocabDone },
                    { label: 'Dialogue Practice', done: l6Summary.dialogueDone },
                    { label: 'Grammar Study', done: l6Summary.grammarDone },
                    { label: 'Interactive 3D Story', done: Boolean(l6Summary.story3dDone) },
                    { label: `Practice Games (${l6Summary.gameStats.gamesWithStars}/2 with stars)`, done: l6Summary.practiceDone },
                  ],
                },
              ].map((lesson) => (
                <div
                  key={lesson.title}
                  className="rounded-2xl border border-[#D5A34A]/40 bg-[#FFFDF8] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#182D2B]">{lesson.title}</h3>
                    <span
                      className={`text-[11px] font-bold tabular-nums ${
                        lesson.summary.isComplete ? 'text-[#2D6A4F]' : 'text-[#8F5B1F]'
                      }`}
                    >
                      {lesson.summary.completedCount}/{lesson.summary.totalCorePavilions}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-[#29231F]">
                    {lesson.items.map((item) => (
                      <li key={item.label} className="flex items-center gap-2">
                        {item.done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2D6A4F]" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-[#8F5B1F]/55" />
                        )}
                        <span className={item.done ? 'font-semibold text-[#182D2B]' : 'text-[#5A4735]'}>
                          {item.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateDestination('academy')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-[#E5C17B] bg-[#8F2028] px-7 py-2.5 text-sm font-bold text-[#FAF4E8] shadow-lg transition-colors hover:bg-[#A92831]"
              >
                <span>Open Chinese Academy</span>
                <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
              </button>
              <button
                type="button"
                onClick={onReturnToCity}
                className="min-h-[48px] rounded-2xl border border-[#D5A34A]/55 bg-[#FFFDF8] px-6 py-2.5 text-xs font-bold text-[#182D2B] hover:border-[#8F2028]"
              >
                Return to City Map
              </button>
            </div>
          </div>
        )}

        {/* OVERVIEW / IDENTITY FORM */}
        {examUnlocked && phase === 'overview' && (
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <form
              onSubmit={(e) => void handleStartQuiz(e)}
              className="rounded-3xl border-2 border-[#D5A34A]/60 bg-[#FAF4E8] p-6 text-[#29231F] shadow-2xl md:p-7 space-y-5"
            >
              <div className="flex items-center gap-2.5 border-b border-[#D5A34A]/30 pb-3.5">
                <UserCheck className="h-5 w-5 text-[#8F2028]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#182D2B]">
                    Student Check-In
                  </h2>
                  <p className="text-xs text-[#5A4735]">
                    Enter your details before starting the timed quiz.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="quiz-full-name" className="block text-xs font-bold text-[#182D2B]">
                    Student Full Name
                  </label>
                  <input
                    id="quiz-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Sarah Ahmed"
                    maxLength={100}
                    className="w-full rounded-xl border-2 border-[#D5A34A]/45 bg-[#FFFDF8] px-4 py-3 text-sm text-[#29231F] outline-none transition-colors focus:border-[#8F2028]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="quiz-university-id" className="block text-xs font-bold text-[#182D2B]">
                    University Student ID
                  </label>
                  <input
                    id="quiz-university-id"
                    type="text"
                    required
                    value={universityId}
                    onChange={(e) => setUniversityId(e.target.value)}
                    placeholder="e.g. U20251234"
                    maxLength={40}
                    className="w-full rounded-xl border-2 border-[#D5A34A]/45 bg-[#FFFDF8] px-4 py-3 font-mono text-sm text-[#29231F] outline-none transition-colors focus:border-[#8F2028]"
                  />
                  <p className="text-[11px] leading-relaxed text-[#5A4735]">
                    Your university ID is strictly private and visible only inside the Teacher Panel. It is used solely to enforce one attempt per student.
                  </p>
                </div>
              </div>

              {questionsError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#8F2028]/35 bg-[#FDF1EC] px-4 py-2.5 text-xs font-semibold text-[#8F2028]"
                >
                  <span>{questionsError}</span>
                  <button
                    type="button"
                    onClick={() => void loadQuestions()}
                    className="underline hover:text-[#182D2B]"
                  >
                    Retry
                  </button>
                </div>
              )}

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#8F2028]/35 bg-[#FDF1EC] px-4 py-2.5 text-xs font-semibold text-[#8F2028]"
                >
                  {formError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={starting || questionsLoading || questions.length === 0}
                  className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[#E5C17B] bg-[#8F2028] px-7 py-3 text-sm font-bold text-[#FAF4E8] shadow-lg transition-colors hover:bg-[#A92831] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <ScrollText className="h-4 w-4 text-[#E5C17B]" />
                  <span>
                    {starting
                      ? 'Starting Quiz…'
                      : questionsLoading
                      ? 'Loading Questions…'
                      : 'Start Final Quiz'}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
                </button>
              </div>
            </form>

            {/* Quick Quiz Guide Card */}
            <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[#E5C17B]/40 bg-[#182D2B]/90 p-6 text-[#FAF4E8] shadow-2xl md:p-7">
              <div className="space-y-4">
                <h3 className="font-display text-lg font-bold text-[#E5C17B]">
                  Before You Begin
                </h3>
                <ul className="space-y-3 text-xs leading-relaxed text-[#FAF4E8]/90 md:text-sm">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#74C69D]" />
                    <span>{displayQuestionCount} multiple-choice questions drawn directly from Lessons 5 and 6.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <span>Your completion time is tracked automatically while you answer.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <span>Only one submission per university student ID is accepted and saved permanently.</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onNavigateDestination('academy')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#E5C17B]/45 bg-[#10201E]/75 px-5 py-2.5 text-xs font-bold text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#10201E]"
              >
                <span>Review Lessons 5 &amp; 6 First</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* PLAYING STATE */}
        {phase === 'playing' && currentQuestion && (
          <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border-2 border-[#D5A34A]/60 bg-[#FAF4E8] p-6 text-[#29231F] shadow-2xl md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5A34A]/30 pb-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#182D2B]">
                <span className="rounded-full bg-[#8F2028] px-3 py-1 text-[#FAF4E8] tabular-nums">
                  Question {currentIdx + 1} / {questions.length}
                </span>
                <span className="text-[#5A4735] tabular-nums">
                  {answeredCount} answered
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#182D2B]/10 px-3 py-1 text-xs font-bold tabular-nums text-[#182D2B]">
                <Clock className="h-3.5 w-3.5 text-[#8F2028]" />
                <span>{formatDuration(elapsedSec)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-base font-bold leading-relaxed text-[#182D2B] md:text-lg">
                {currentQuestion.promptEn}
              </p>
              {currentQuestion.promptZh && (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#D5A34A]/35 bg-[#FFFDF8] px-4 py-3">
                  <ChineseText
                    zh={currentQuestion.promptZh}
                    pinyin={currentQuestion.promptPinyin ?? ''}
                    size="lg"
                    tone="dark"
                    align="left"
                    zhClassName="text-xl md:text-2xl font-bold text-[#182D2B]"
                    pinyinClassName="text-xs text-[#8F5B1F]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      speakMandarin(currentQuestion.audioZh || currentQuestion.promptZh!, muted)
                    }
                    aria-label={`Play prompt ${currentQuestion.promptZh}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8F2028] text-[#FAF4E8] shadow-sm hover:bg-[#A92831]"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {currentQuestion.options.map((opt) => {
                const selected = answers[currentQuestion.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(currentQuestion.id, opt.id)}
                    className={`flex min-h-[60px] items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                      selected
                        ? 'border-[#8F2028] bg-[#8F2028] text-[#FAF4E8] shadow-md'
                        : 'border-[#D5A34A]/40 bg-[#FFFDF8] text-[#29231F] hover:border-[#8F2028]'
                    }`}
                  >
                    {opt.labelZh ? (
                      <ChineseText
                        zh={opt.labelZh}
                        pinyin={opt.labelPinyin ?? ''}
                        en={opt.labelEn}
                        size="sm"
                        tone={selected ? 'light' : 'dark'}
                        align="left"
                        zhClassName="text-base font-bold"
                      />
                    ) : (
                      <span className="text-sm font-semibold leading-snug">
                        {opt.labelEn ?? ''}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D5A34A]/30 pt-4">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[44px] rounded-xl border border-[#D5A34A]/55 bg-[#FFFDF8] px-5 py-2 text-xs font-bold text-[#182D2B] hover:border-[#8F2028] disabled:opacity-40"
              >
                Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#182D2B] px-6 py-2 text-xs font-bold text-[#FAF4E8] hover:bg-[#23423F]"
                >
                  <span>Next Question</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={() => void handleSubmitQuiz()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#E5C17B] bg-[#8F2028] px-6 py-2 text-xs font-bold text-[#FAF4E8] shadow-md hover:bg-[#A92831] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Award className="h-4 w-4 text-[#E5C17B]" />
                  <span>{allAnswered ? 'Submit Final Quiz' : `Answer All (${answeredCount}/${questions.length})`}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* SUBMITTING */}
        {phase === 'submitting' && (
          <div className="mx-auto max-w-lg rounded-3xl border border-[#D5A34A]/55 bg-[#FAF4E8] p-10 text-center text-[#182D2B] shadow-2xl">
            <p className="font-display text-lg font-bold">Saving your quiz result securely…</p>
            <p className="mt-1 text-xs text-[#5A4735]">Checking one-attempt policy with the server.</p>
          </div>
        )}

        {/* SUBMITTED */}
        {phase === 'submitted' && submitMessage && (
          <div className="mx-auto max-w-xl space-y-5 rounded-3xl border-2 border-[#D5A34A]/65 bg-[#FAF4E8] p-7 text-center text-[#29231F] shadow-2xl">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-[#FAF4E8] shadow-lg ${
                submitMessage.kind === 'success'
                  ? 'bg-[#2D6A4F]'
                  : submitMessage.kind === 'duplicate'
                  ? 'bg-[#8F5B1F]'
                  : 'bg-[#8F2028]'
              }`}
            >
              {submitMessage.kind === 'success' ? (
                <Trophy className="h-8 w-8 text-[#E5C17B]" />
              ) : (
                <ShieldAlert className="h-8 w-8 text-[#E5C17B]" />
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-[#182D2B]">
                {submitMessage.kind === 'success'
                  ? 'Quiz Submitted!'
                  : submitMessage.kind === 'duplicate'
                  ? 'Attempt Already Recorded'
                  : 'Submission Not Saved'}
              </h2>
              <p className="text-sm leading-relaxed text-[#5A4735]">{submitMessage.text}</p>
            </div>

            {submitMessage.kind === 'success' &&
              typeof submitMessage.score === 'number' &&
              typeof submitMessage.maxScore === 'number' && (
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#D5A34A]/40 bg-[#FFFDF8] p-3 sm:gap-3 sm:p-4">
                <div>
                  <p className="text-[11px] font-bold text-[#8F5B1F]">Score</p>
                  <p className="font-display text-lg font-bold tabular-nums text-[#182D2B] sm:text-2xl">
                    {submitMessage.score}/{submitMessage.maxScore}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-[#8F5B1F]">Percentage</p>
                  <p className="font-display text-lg font-bold tabular-nums text-[#8F2028] sm:text-2xl">
                    {submitMessage.percentage}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-[#8F5B1F]">Time</p>
                  <p className="font-display text-lg font-bold tabular-nums text-[#365D75] sm:text-2xl">
                    {formatDuration(submitMessage.timeSec ?? 0)}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onReturnToCity}
                className="min-h-[44px] rounded-2xl bg-[#182D2B] px-6 py-2.5 text-xs font-bold text-[#FAF4E8] hover:bg-[#23423F]"
              >
                Return to City Map
              </button>
              <button
                type="button"
                onClick={() => {
                  startTimeRef.current = null;
                  attemptTokenRef.current = null;
                  setPhase('overview');
                  setSubmitMessage(null);
                }}
                className="min-h-[44px] rounded-2xl border border-[#D5A34A]/55 bg-[#FFFDF8] px-5 py-2.5 text-xs font-bold text-[#182D2B] hover:border-[#8F2028]"
              >
                Back to Final Quiz
              </button>
            </div>
          </div>
        )}

        {/* PUBLIC STUDENT LEADERBOARD (STRICTLY NO UNIVERSITY IDs) */}
        <div className="overflow-hidden rounded-3xl border border-[#D5A34A]/50 bg-[#FAF4E8] text-[#29231F] shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5A34A]/35 bg-[#182D2B] px-6 py-4 text-[#FAF4E8]">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-[#E5C17B]" />
              <div>
                <h2 className="font-display text-base font-bold">Public Student Leaderboard</h2>
                <p className="text-[11px] text-[#E5C17B]/85">
                  University student IDs are kept strictly private inside the Teacher Panel.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadLeaderboard()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E5C17B]/45 bg-[#10201E] px-3 py-1.5 text-xs font-semibold text-[#E5C17B] hover:border-[#E5C17B]"
            >
              <RefreshCw className={`h-3 w-3 ${lbLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Mobile Leaderboard Cards (<640px) */}
          <div className="divide-y divide-[#D5A34A]/25 sm:hidden">
            {lbLoading ? (
              <p className="px-5 py-8 text-center text-xs text-[#5A4735]">
                Loading leaderboard…
              </p>
            ) : lbError ? (
              <p className="px-5 py-8 text-center text-xs font-semibold text-[#8F2028]">
                {lbError}
              </p>
            ) : leaderboard.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-[#5A4735]">
                No completed final quizzes yet. Be the first student to complete it!
              </p>
            ) : (
              leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
                    idx % 2 === 1 ? 'bg-[#F8F2E6]/70' : 'bg-[#FFFDF8]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#8F2028]/10 text-xs font-bold tabular-nums text-[#8F2028]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#182D2B]">
                        {entry.displayName}
                      </p>
                      <p className="text-[11px] text-[#5A4735]">
                        {formatSubmissionDate(entry.submittedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-xs font-bold text-[#182D2B]">
                      {entry.score}/{entry.maxScore} ({entry.percentage}%)
                    </p>
                    <p className="text-[11px] font-semibold text-[#365D75]">
                      {formatDuration(entry.completionSeconds)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D5A34A]/35 bg-[#F4EAD5] text-xs font-bold text-[#182D2B]">
                  <th className="px-4 py-3 text-center">Rank</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3 text-center">Score</th>
                  <th className="px-4 py-3 text-center">Completion Time</th>
                  <th className="px-4 py-3">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5A34A]/20">
                {lbLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-xs text-[#5A4735]">
                      Loading leaderboard…
                    </td>
                  </tr>
                ) : lbError ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-xs font-semibold text-[#8F2028]">
                      {lbError}
                    </td>
                  </tr>
                ) : leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-xs text-[#5A4735]">
                      No completed final quizzes yet. Be the first student to complete it!
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((entry, idx) => (
                    <tr key={entry.id} className={idx % 2 === 1 ? 'bg-[#F8F2E6]/70' : 'bg-[#FFFDF8]'}>
                      <td className="px-4 py-3 text-center text-xs font-bold tabular-nums text-[#8F2028]">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#182D2B]">
                        {entry.displayName}
                      </td>
                      <td className="px-4 py-3 text-center text-xs font-bold tabular-nums text-[#182D2B]">
                        {entry.score}/{entry.maxScore} ({entry.percentage}%)
                      </td>
                      <td className="px-4 py-3 text-center text-xs font-semibold tabular-nums text-[#365D75]">
                        {formatDuration(entry.completionSeconds)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5A4735]">
                        {formatSubmissionDate(entry.submittedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
