import { Info } from "lucide-react";
import { useEffect, useReducer, useRef } from "react";
import { ApiError, streamRunStage } from "./api/client";
import type {
  BenchMemberDecision,
  InterviewScore,
  OwnTechnologyOption,
  Run,
  StreamEvent,
  TechnologyOption,
} from "./api/types";
import { BenchMatchView } from "./components/BenchMatchView";
import { BriefForm } from "./components/BriefForm";
import { CandidateRankingView } from "./components/CandidateRankingView";
import { FollowUpView } from "./components/FollowUpView";
import { InterviewView } from "./components/InterviewView";
import { KickoffSummaryView } from "./components/KickoffSummaryView";
import { ProjectReadingView } from "./components/ProjectReadingView";
import { SidePanel } from "./components/SidePanel";
import { TechnologyCheckView } from "./components/TechnologyCheckView";
import { TechnologyOptionsView } from "./components/TechnologyOptionsView";
import { TechnologyPlanView } from "./components/TechnologyPlanView";
import {
  canChangeTechnology,
  candidatesNotInterviewed,
  initialRunAppState,
  newRun,
  runReducer,
  withInterviewFinished,
  withTechnologyCleared,
} from "./runReducer";

export default function App() {
  const [state, dispatch] = useReducer(runReducer, initialRunAppState);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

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

  function startRun(briefText: string) {
    const run = newRun({ text: briefText });
    dispatch({ type: "started", run });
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
  function changeTechnology() {
    const run = state.run && withTechnologyCleared(state.run);
    if (!run) return;
    const message =
      "Change the technology? The Technology Plan, the Reviewer's check and your choice of role will be cleared, and the Technology Plan rebuilt for the new choice.";
    if (!window.confirm(message)) return;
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
    document.getElementById("candidates")?.scrollIntoView({ behavior: "smooth" });
  }

  /** After a failure: re-run from the Run state, which keeps every finished agent's work. */
  function retry() {
    if (state.run) continueRun(state.run);
  }

  /** New Run: back to an empty Brief screen. A Run in progress is lost, so ask first. */
  function startNewRun() {
    if (runInProgress && !window.confirm("Start a New Run? This Run will be lost.")) return;
    abortRef.current?.abort();
    dispatch({ type: "reset" });
  }

  const { status, run, humanGate, sidePanel, error } = state;
  const chosenCandidate =
    run?.ranked_candidates?.find((entry) => entry.candidate.id === run.candidate_to_interview) ??
    null;
  const anyoneLeftToInterview = run ? candidatesNotInterviewed(run).length > 0 : false;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 print:hidden">
        <div>
          <h1 className="text-xl font-semibold">Brief-to-Hire</h1>
          <p className="text-sm text-slate-600">
            From a client Brief to a staffed role, with a team of AI agents.
          </p>
        </div>
        {run !== null && (
          <button
            type="button"
            onClick={startNewRun}
            className="shrink-0 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
          >
            New Run
          </button>
        )}
      </header>

      {/* Download PDF prints only the Kickoff Summary: everything else is print:hidden. */}
      <main className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[1fr_22rem] print:block print:max-w-none print:p-0">
        <div className="space-y-6">
          {run === null ? (
            <BriefForm onSubmit={startRun} />
          ) : (
            <>
              <div className="space-y-6 print:hidden">
                <details className="rounded-md border border-slate-200 p-3 text-sm">
                  <summary className="cursor-pointer font-medium">The Brief</summary>
                  <p className="mt-2 whitespace-pre-wrap text-slate-700">{run.brief.text}</p>
                </details>

                {run.follow_up && (
                  <FollowUpView
                    followUp={run.follow_up}
                    canAnswer={status === "stopped" && humanGate?.kind === "answer_follow_up"}
                    onAnswer={answerFollowUp}
                  />
                )}

                {run.project_reading && <ProjectReadingView reading={run.project_reading} />}

                {run.technology_options && (
                  <TechnologyOptionsView
                    options={run.technology_options}
                    picked={run.picked_option}
                    ownOption={run.own_option}
                    questions={run.technology_questions}
                    canChoose={status === "stopped" && humanGate?.kind === "pick_technology_option"}
                    onPick={pickOption}
                    onUseOwn={useOwnOption}
                    onAsk={askTechnologyQuestion}
                    canChangeTechnology={canChangeTechnology(run)}
                    technologyLocked={run.bench_match !== null}
                    onChangeTechnology={changeTechnology}
                  />
                )}

                {run.technology_check && <TechnologyCheckView check={run.technology_check} />}

                {run.technology_plan && (
                  <TechnologyPlanView
                    plan={run.technology_plan}
                    review={run.technology_plan_review}
                    sendBack={run.technology_plan_send_back}
                    chosenRole={run.chosen_role}
                    canChooseRole={status === "stopped" && humanGate?.kind === "choose_role"}
                    onChooseRole={chooseRole}
                  />
                )}

                {run.bench_match && run.chosen_role && (
                  <BenchMatchView
                    benchMatch={run.bench_match}
                    focusRole={run.chosen_role}
                    decision={run.bench_member_decision}
                    canDecide={status === "stopped" && humanGate?.kind === "decide_bench_match"}
                    onDecide={decideBenchMember}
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

              {run.kickoff_summary && <KickoffSummaryView summary={run.kickoff_summary} />}

              {error && state.budgetUsedUp && (
                <div
                  role="status"
                  className="print:hidden flex items-start gap-2 rounded-md bg-slate-100 p-3 text-sm text-slate-800"
                >
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{error}</span>
                </div>
              )}

              {error && !state.budgetUsedUp && (
                <div role="alert" className="print:hidden flex items-center justify-between gap-3 rounded-md bg-red-50 p-3 text-sm text-red-800">
                  <span>{error}</span>
                  {status === "failed" && state.canRetry && (
                    <button
                      type="button"
                      onClick={retry}
                      className="shrink-0 rounded-md border border-red-300 bg-white px-3 py-1 font-medium hover:bg-red-100"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

            </>
          )}
        </div>

        <div className="print:hidden">
          <SidePanel
            events={sidePanel}
            running={status === "running"}
            waitingFor={humanGate?.prompt ?? null}
            finished={status === "stopped" && run?.kickoff_summary != null}
          />
        </div>
      </main>
    </div>
  );
}
