import {
  ArrowLeft,
  CircleAlert,
  Eye,
  EyeOff,
  FileText,
  Info,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ApiError, getSampleBriefs, streamRunStage } from "./api/client";
import type {
  BenchMemberDecision,
  InterviewScore,
  OwnTechnologyOption,
  Run,
  SampleBrief,
  StreamEvent,
  TechnologyOption,
} from "./api/types";
import { BenchMatchView } from "./components/BenchMatchView";
import { BriefForm } from "./components/BriefForm";
import { CandidateRankingView } from "./components/CandidateRankingView";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { FollowUpView } from "./components/FollowUpView";
import { InterviewView } from "./components/InterviewView";
import { KickoffSummaryView } from "./components/KickoffSummaryView";
import { LandingPage } from "./components/LandingPage";
import { ProjectReadingView } from "./components/ProjectReadingView";
import { RunStepper } from "./components/RunStepper";
import { MobileActivityBar, SidePanel, currentWorkingAgent } from "./components/SidePanel";
import { TechnologyCheckView } from "./components/TechnologyCheckView";
import { TechnologyOptionsView } from "./components/TechnologyOptionsView";
import { TechnologyPlanView } from "./components/TechnologyPlanView";
import {
  BrandMark,
  Button,
  StageCard,
  StageRequestProvider,
  scrollToElement,
  type StageRequest,
} from "./components/ui";
import {
  canChangeTechnology,
  candidatesNotInterviewed,
  initialRunAppState,
  newRun,
  runReducer,
  withInterviewFinished,
  withTechnologyCleared,
} from "./runReducer";

type PendingDialog = "new_run" | "return_overview" | "change_technology" | null;
type AppView = "landing" | "workspace";

function briefExcerpt(text: string): string {
  const singleLine = text.replace(/\s+/g, " ").trim();
  return singleLine.length > 96 ? `${singleLine.slice(0, 96)}…` : singleLine;
}

export default function App() {
  const [state, dispatch] = useReducer(runReducer, initialRunAppState);
  const [view, setView] = useState<AppView>("landing");
  const [showActivity, setShowActivity] = useState(true);
  const [draftBrief, setDraftBrief] = useState<{ text: string; sampleId: string | null }>({
    text: "",
    sampleId: null,
  });
  const [samples, setSamples] = useState<SampleBrief[]>([]);
  const [loadingSamples, setLoadingSamples] = useState(true);
  const [samplesError, setSamplesError] = useState<string | null>(null);
  const [pendingDialog, setPendingDialog] = useState<PendingDialog>(null);
  // The latest request to open or close finished stages (stepper, Expand all, Collapse all).
  const [stageRequest, setStageRequest] = useState<StageRequest | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);
  /** True while the Brief editor holds text the user typed (not an untouched sample). */
  const hasTypedBriefRef = useRef(false);
  const onTypedBriefChange = useCallback((hasTypedBrief: boolean) => {
    hasTypedBriefRef.current = hasTypedBrief;
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  const loadSamples = useCallback(() => {
    let ignore = false;
    setLoadingSamples(true);
    setSamplesError(null);
    getSampleBriefs()
      .then((data) => {
        if (!ignore) {
          setSamples(data);
          setLoadingSamples(false);
        }
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setSamplesError(
            error instanceof ApiError ? error.message : "Couldn't load the sample Briefs.",
          );
          setLoadingSamples(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => loadSamples(), [loadSamples]);

  // Nothing is saved: refreshing or leaving mid-Run asks the browser to warn first (§5).
  const runInProgress = state.run !== null && state.run.kickoff_summary === null;
  useEffect(() => {
    if (!runInProgress) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = ""; // older browsers need this to show the warning
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [runInProgress]);

  // Bring errors into view so failures mid-Run are never stranded below the fold.
  useEffect(() => {
    if (state.error) scrollToElement(errorRef.current, "nearest");
  }, [state.error]);

  /** Send the Run to the server and stream events until it reaches the next Human Gate. */
  async function runStage(run: Run) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let finished = false;
    const onEvent = (event: StreamEvent) => {
      if (event.type === "run" || event.type === "error") finished = true;
      dispatch({ type: "received", event });
    };
    try {
      await streamRunStage(run, onEvent, controller.signal);
      if (!finished && !controller.signal.aborted) {
        dispatch({
          type: "failed",
          message: "The connection closed before the step finished.",
          canRetry: true,
        });
      }
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Something went wrong.";
      const canRetry = error instanceof ApiError ? error.canRetry : true;
      dispatch({ type: "failed", message, canRetry });
    }
  }

  function openWorkspace(
    nextDraft: { text: string; sampleId: string | null } = { text: "", sampleId: null },
  ) {
    setDraftBrief(nextDraft);
    setView("workspace");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function startRun(briefText: string) {
    const run = newRun({ text: briefText });
    setStageRequest(null);
    setView("workspace");
    dispatch({ type: "started", run });
    window.scrollTo({ top: 0, behavior: "auto" });
    void runStage(run);
  }

  /** Send the Run back to the server to carry on, keeping the side panel history. */
  function continueRun(run: Run) {
    dispatch({ type: "continued", run });
    void runStage(run);
  }

  /** Human Gate: the answer to the Project Reader's one question about a thin Brief. */
  function answerFollowUp(answer: string) {
    const followUp = state.run?.follow_up;
    if (state.run && followUp) continueRun({ ...state.run, follow_up: { ...followUp, answer } });
  }

  /** Options Human Gate: a question for the Tech Advisor, answered on the server. */
  function askTechnologyQuestion(question: string) {
    if (!state.run) return;
    const questions = [...state.run.technology_questions, { question, answer: null }];
    continueRun({ ...state.run, technology_questions: questions });
  }

  /** Options Human Gate: the pick goes into the Run state, which is sent back to continue. */
  function pickOption(option: TechnologyOption) {
    if (state.run) continueRun({ ...state.run, picked_option: option });
  }

  /** Options Human Gate: an edited or written option, which the Tech Advisor checks first. */
  function useOwnOption(option: OwnTechnologyOption) {
    if (state.run) continueRun({ ...state.run, own_option: option });
  }

  /** Back to the options before the Bench Matcher runs; the Technology Plan is rebuilt. */
  function requestChangeTechnology() {
    if (!state.run || !withTechnologyCleared(state.run)) return;
    setPendingDialog("change_technology");
  }

  function confirmChangeTechnology() {
    setPendingDialog(null);
    const run = state.run && withTechnologyCleared(state.run);
    if (!run) return;
    abortRef.current?.abort();
    continueRun(run);
  }

  /** Human Gate: the role of the Technology Plan to staff (the Focus Role). */
  function chooseRole(title: string) {
    if (state.run) continueRun({ ...state.run, chosen_role: title });
  }

  /** Bench Member Human Gate: assign the Strong or Close Match, or look at Candidates instead. */
  function decideBenchMember(decision: BenchMemberDecision) {
    if (state.run) continueRun({ ...state.run, bench_member_decision: decision });
  }

  /** Human Gate: the chosen Candidate goes into the Run state, which is sent back to continue. */
  function chooseCandidate(candidateId: string) {
    if (state.run) continueRun({ ...state.run, candidate_to_interview: candidateId });
  }

  /** Interview Human Gate: scores stay in the browser's Run state until the user decides. */
  function scoreAnswer(questionIndex: number, score: InterviewScore) {
    dispatch({ type: "scored", questionIndex, score });
  }

  /**
   * Interview Human Gate, before scoring: ask the Interviewer once, in the user's own words, to
   * change this Candidate's questions. The Reviewer checks the new set, then the Run is back here.
   */
  function changeQuestions(note: string) {
    if (state.run) continueRun({ ...state.run, question_change: { note } });
  }

  /** Interview Human Gate: Hire sends the Run back to write the Kickoff Summary. */
  function hire() {
    if (state.run) continueRun({ ...state.run, interview_decision: "hire" });
  }

  /** Interview Human Gate: End the Run writes the Kickoff Summary with the Focus Role open. */
  function endRun() {
    if (state.run) continueRun({ ...state.run, interview_decision: "end_run" });
  }

  /** Interview Human Gate: keep this Interview's result and go back to choose another Candidate. */
  function interviewAnother() {
    const run = state.run && withInterviewFinished(state.run);
    if (!run) return;
    continueRun(run);
    scrollToElement(document.getElementById("candidates"));
  }

  /** After a failure: re-run from the Run state, which keeps every finished agent's work. */
  function retry() {
    if (state.run) continueRun(state.run);
  }

  /** New Run: back to an empty Brief screen. A Run in progress is lost, so confirm first. */
  function requestNewRun() {
    if (runInProgress) {
      setPendingDialog("new_run");
      return;
    }
    confirmNewRun();
  }

  function confirmNewRun() {
    setPendingDialog(null);
    abortRef.current?.abort();
    setDraftBrief({ text: "", sampleId: null });
    setView("workspace");
    dispatch({ type: "reset" });
  }

  /**
   * Return to the Overview landing page. Nothing is saved, so confirm whenever this would
   * throw work away: a Run (in progress or finished) or a Brief the user has typed.
   */
  function requestReturnOverview() {
    if (state.run !== null || hasTypedBriefRef.current) {
      setPendingDialog("return_overview");
      return;
    }
    confirmReturnOverview();
  }

  function confirmReturnOverview() {
    setPendingDialog(null);
    hasTypedBriefRef.current = false;
    abortRef.current?.abort();
    dispatch({ type: "reset" });
    setView("landing");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /** Stepper: open the step's finished stages, then scroll to the first one on the page. */
  function openStep(stageIds: string[]) {
    setStageRequest({ open: true, stageIds });
    // Wait for the opened stages to render, so the scroll lands on their final position.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const first = stageIds.map((id) => document.getElementById(id)).find(Boolean) ?? null;
        scrollToElement(first);
      }),
    );
  }

  const { status, run, humanGate, sidePanel, error } = state;
  const chosenCandidate =
    run?.ranked_candidates?.find((entry) => entry.candidate.id === run.candidate_to_interview) ??
    null;
  const anyoneLeftToInterview = run ? candidatesNotInterviewed(run).length > 0 : false;
  const workingAgent = currentWorkingAgent(sidePanel, status === "running");
  const canChangeTech = run ? canChangeTechnology(run) : false;
  const showLanding = view === "landing" && run === null;

  return (
    <div className="min-h-screen bg-canvas text-ink print:min-h-0 print:bg-white">
      <div className="sticky top-0 z-20 print:hidden">
        <header className="border-b border-hairline bg-paper/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={
                showLanding
                  ? () => window.scrollTo({ top: 0, behavior: "smooth" })
                  : requestReturnOverview
              }
              className="flex min-w-0 items-center gap-3 rounded-lg text-left transition-opacity hover:opacity-85"
            >
              <BrandMark className="size-8 sm:size-9" />
              <div className={run !== null ? "hidden min-w-0 sm:block" : "min-w-0"}>
                <span className="block truncate text-base font-semibold tracking-[-0.02em] text-ink sm:text-lg">
                  Brief-to-Hire
                </span>
                <span className="hidden truncate text-xs text-ink-muted sm:block">
                  From a Brief to a Technology Plan, a staffed Focus Role, and a Kickoff
                  Summary.
                </span>
              </div>
            </button>

            {showLanding ? (
              <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                <nav
                  aria-label="Overview sections"
                  className="hidden items-center gap-5 text-sm md:flex"
                >
                  <a
                    href="#how-it-works"
                    className="font-medium text-ink-secondary transition-colors hover:text-ink"
                  >
                    How it works
                  </a>
                  <a
                    href="#fair-hiring"
                    className="font-medium text-ink-secondary transition-colors hover:text-ink"
                  >
                    Fair hiring
                  </a>
                </nav>
                <Button variant="primary" size="sm" onClick={() => openWorkspace()}>
                  <FileText className="size-3.5" aria-hidden />
                  Start a Run
                </Button>
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={requestReturnOverview}
                  aria-label="Back to overview"
                >
                  <ArrowLeft className="size-3.5" aria-hidden />
                  <span>Overview</span>
                </Button>
                <Button
                  variant={showActivity ? "quiet" : "secondary"}
                  size="sm"
                  onClick={() => setShowActivity((prev) => !prev)}
                  aria-pressed={showActivity}
                  aria-label={showActivity ? "Hide agent activity" : "Show agent activity"}
                  title={showActivity ? "Hide agent activity" : "Show agent activity"}
                  className={`lg:hidden ${
                    !showActivity
                      ? "border-petrol-border bg-petrol-subtle text-petrol hover:border-petrol"
                      : ""
                  }`}
                >
                  {showActivity ? (
                    <Eye className="size-4" aria-hidden />
                  ) : (
                    <EyeOff className="size-4" aria-hidden />
                  )}
                  {!showActivity && status === "running" && (
                    <span
                      className="size-1.5 rounded-full bg-petrol animate-pulse motion-reduce:animate-none"
                      aria-hidden
                    />
                  )}
                </Button>
                {run !== null && (
                  <Button variant="secondary" size="sm" onClick={requestNewRun}>
                    <RotateCcw className="size-3.5" aria-hidden />
                    New Run
                  </Button>
                )}
              </div>
            )}
          </div>
        </header>

        {!showLanding && (
          <RunStepper run={run} status={status} humanGate={humanGate} onOpenStep={openStep} />
        )}
      </div>

      {showLanding ? (
        <main className="print:hidden">
          <LandingPage
            samples={samples}
            loadingSamples={loadingSamples}
            samplesError={samplesError}
            onReloadSamples={loadSamples}
            onStartBlank={() => openWorkspace()}
            onPreviewSample={(sample) =>
              openWorkspace({ text: sample.text, sampleId: sample.id })
            }
          />
        </main>
      ) : (
        /* Download PDF prints only the Kickoff Summary: everything else is print:hidden. */
        <div
          className={`mx-auto px-4 py-6 sm:px-6 print:block print:max-w-none print:p-0 ${
            showActivity
              ? "grid max-w-[1280px] gap-6 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8"
              : "max-w-[920px]"
          }`}
        >
          <main className="min-w-0 space-y-5 print:space-y-0">
            {run !== null && showActivity && (
              <MobileActivityBar
                events={sidePanel}
                running={status === "running"}
                waitingFor={humanGate?.prompt ?? null}
                finished={status === "stopped" && run.kickoff_summary != null}
                onHide={() => setShowActivity(false)}
              />
            )}

            {run === null ? (
              <BriefForm
                samples={samples}
                loadingSamples={loadingSamples}
                samplesError={samplesError}
                onReloadSamples={loadSamples}
                initialText={draftBrief.text}
                initialSampleId={draftBrief.sampleId}
                onTypedBriefChange={onTypedBriefChange}
                onSubmit={startRun}
              />
            ) : (
              <>
                <StageRequestProvider value={stageRequest}>
                  <div className="space-y-5 print:hidden">
                    {run.project_reading && (
                      <div className="flex items-center justify-end gap-2 px-2 pb-1 pt-2 text-xs">
                        <span className="text-ink-muted">Finished steps:</span>
                        <button
                          type="button"
                          onClick={() => setStageRequest({ open: true, stageIds: "all" })}
                        aria-label="Expand all finished steps"
                          className="rounded-md px-1.5 py-1 font-medium text-petrol transition-colors hover:bg-rail hover:text-petrol-hover"
                        >
                          Expand all
                        </button>
                        <span className="text-ink-muted" aria-hidden>
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => setStageRequest({ open: false, stageIds: "all" })}
                        aria-label="Collapse all finished steps"
                          className="rounded-md px-1.5 py-1 font-medium text-petrol transition-colors hover:bg-rail hover:text-petrol-hover"
                        >
                          Collapse all
                        </button>
                      </div>
                    )}
                    <StageCard
                      id="stage-brief"
                      title="The Brief"
                      state="completed"
                      receipt={briefExcerpt(run.brief.text)}
                    >
                      <p className="max-w-[68ch] whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary">
                        {run.brief.text}
                      </p>
                    </StageCard>

                    {run.follow_up && (
                      <FollowUpView
                        followUp={run.follow_up}
                        canAnswer={status === "stopped" && humanGate?.kind === "answer_follow_up"}
                        onAnswer={answerFollowUp}
                      />
                    )}

                    {run.project_reading && (
                      <ProjectReadingView
                        reading={run.project_reading}
                        completed={
                          run.technology_options !== null ||
                          run.technology_check !== null ||
                          run.technology_plan !== null
                        }
                      />
                    )}

                    {run.technology_options && (
                      <TechnologyOptionsView
                        options={run.technology_options}
                        picked={run.picked_option}
                        ownOption={run.own_option}
                        questions={run.technology_questions}
                        canChoose={
                          status === "stopped" && humanGate?.kind === "pick_technology_option"
                        }
                        onPick={pickOption}
                        onUseOwn={useOwnOption}
                        onAsk={askTechnologyQuestion}
                        canChangeTechnology={canChangeTech}
                        technologyLocked={run.bench_match !== null}
                        onChangeTechnology={requestChangeTechnology}
                        completed={run.technology_plan !== null}
                      />
                    )}

                    {run.technology_check && (
                      <TechnologyCheckView
                        check={run.technology_check}
                        completed={run.chosen_role !== null}
                      />
                    )}

                    {run.technology_plan && (
                      <TechnologyPlanView
                        plan={run.technology_plan}
                        review={run.technology_plan_review}
                        sendBack={run.technology_plan_send_back}
                        chosenRole={run.chosen_role}
                        canChooseRole={status === "stopped" && humanGate?.kind === "choose_role"}
                        onChooseRole={chooseRole}
                        canChangeTechnology={canChangeTech}
                        onChangeTechnology={requestChangeTechnology}
                      />
                    )}

                    {run.bench_match && run.chosen_role && (
                      <BenchMatchView
                        benchMatch={run.bench_match}
                        focusRole={run.chosen_role}
                        decision={run.bench_member_decision}
                        canDecide={status === "stopped" && humanGate?.kind === "decide_bench_match"}
                        onDecide={decideBenchMember}
                        completed={
                          run.bench_member_decision !== null ||
                          (run.bench_match.match_type === "no_match" &&
                            run.ranked_candidates !== null)
                        }
                      />
                    )}

                    {run.ranked_candidates && (
                      <CandidateRankingView
                        ranked={run.ranked_candidates}
                        earlierInterviews={run.earlier_interviews}
                        chosenId={run.candidate_to_interview}
                        canChoose={status === "stopped" && humanGate?.kind === "choose_candidate"}
                        onChoose={chooseCandidate}
                      />
                    )}

                    {chosenCandidate && run.interview_questions && (
                      <InterviewView
                        chosen={chosenCandidate}
                        questions={run.interview_questions}
                        review={run.interview_questions_review}
                        sendBack={run.interview_questions_send_back}
                        questionChange={run.question_change}
                        questionsChanged={run.questions_changed}
                        onChangeQuestions={changeQuestions}
                        scores={run.interview_scores}
                        canScore={status === "stopped" && humanGate?.kind === "interview"}
                        onScore={scoreAnswer}
                        decision={run.interview_decision}
                        onHire={hire}
                        canInterviewAnother={anyoneLeftToInterview}
                        onInterviewAnother={interviewAnother}
                        onEndRun={endRun}
                      />
                    )}
                  </div>
                </StageRequestProvider>

                {workingAgent && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-3 rounded-xl bg-petrol-subtle px-5 py-4 text-sm text-petrol ring-1 ring-petrol-border/70 print:hidden"
                  >
                    <Loader2
                      className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
                      aria-hidden
                    />
                    <span className="font-medium">
                      {workingAgent === "Kickoff Summary"
                        ? "Assembling the one-page Kickoff Summary…"
                        : `${workingAgent} is working…`}
                    </span>
                  </div>
                )}

                {run.kickoff_summary && <KickoffSummaryView summary={run.kickoff_summary} />}

                {error && state.budgetUsedUp && (
                  <div
                    ref={errorRef}
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl bg-rail p-4 text-sm text-ink-secondary print:hidden"
                  >
                    <Info className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden />
                    <span>{error}</span>
                  </div>
                )}

                {error && !state.budgetUsedUp && (
                  <div
                    ref={errorRef}
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-crimson-subtle p-4 text-sm text-crimson ring-1 ring-crimson-border/70 print:hidden"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <span className="min-w-0">
                        {error} Completed steps are kept so you can retry from here.
                      </span>
                    </div>
                    {status === "failed" && state.canRetry && (
                      <Button variant="danger" size="sm" onClick={retry} className="shrink-0">
                        Retry step
                      </Button>
                    )}
                  </div>
                )}
              </>
            )}
          </main>

          {showActivity ? (
            <div className="min-w-0 print:hidden">
              <SidePanel
                events={sidePanel}
                running={status === "running"}
                waitingFor={humanGate?.prompt ?? null}
                finished={status === "stopped" && run?.kickoff_summary != null}
                failed={status === "failed"}
                onHide={() => setShowActivity(false)}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowActivity(true)}
              aria-label="Show agent activity"
              title="Show agent activity"
              className="surface-card fixed right-5 top-[8.75rem] z-20 hidden size-10 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-petrol-subtle hover:text-petrol lg:inline-flex print:hidden"
            >
              <EyeOff className="size-4" aria-hidden />
              {status === "running" && (
                <span
                  className="absolute right-2 top-2 size-2 rounded-full bg-petrol animate-pulse motion-reduce:animate-none"
                  aria-hidden
                />
              )}
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={pendingDialog === "new_run"}
        title="Start a New Run?"
        message="This Run is still in progress and nothing is saved on the server. Starting a New Run will clear all current progress."
        confirmLabel="Discard and start New Run"
        destructive
        onConfirm={confirmNewRun}
        onCancel={() => setPendingDialog(null)}
      />

      <ConfirmDialog
        open={pendingDialog === "return_overview"}
        title="Return to Overview?"
        message={
          runInProgress
            ? "This Run is still in progress and nothing is saved on the server. Returning to the overview will clear all current progress."
            : run !== null
              ? "The Kickoff Summary isn't saved anywhere. Download it as a PDF first if you want to keep it. Returning to the overview clears it."
              : "Your Brief isn't saved. Returning to the overview clears what you've typed."
        }
        confirmLabel="Discard and return"
        destructive
        onConfirm={confirmReturnOverview}
        onCancel={() => setPendingDialog(null)}
      />

      <ConfirmDialog
        open={pendingDialog === "change_technology"}
        title="Change the technology?"
        message="The Technology Plan, the Reviewer's check, and your choice of role will be cleared so the Tech Advisor can rebuild the plan for your new choice."
        confirmLabel="Rebuild Technology Plan"
        onConfirm={confirmChangeTechnology}
        onCancel={() => setPendingDialog(null)}
      />
    </div>
  );
}
