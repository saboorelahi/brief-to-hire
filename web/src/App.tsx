import { useEffect, useReducer, useRef } from "react";
import { ApiError, streamRunStage } from "./api/client";
import type { InterviewScore, Run, StreamEvent, TechnologyOption } from "./api/types";
import { BenchMatchView } from "./components/BenchMatchView";
import { BriefForm } from "./components/BriefForm";
import { CandidateRankingView } from "./components/CandidateRankingView";
import { InterviewView } from "./components/InterviewView";
import { ProjectReadingView } from "./components/ProjectReadingView";
import { SidePanel } from "./components/SidePanel";
import { TechnologyOptionsView } from "./components/TechnologyOptionsView";
import { TechnologyPlanView } from "./components/TechnologyPlanView";
import { initialRunAppState, newRun, runReducer } from "./runReducer";

export default function App() {
  const [state, dispatch] = useReducer(runReducer, initialRunAppState);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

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
        dispatch({ type: "failed", message: "The connection closed before the step finished." });
      }
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Something went wrong.";
      dispatch({ type: "failed", message });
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

  /** Human Gate: the pick goes into the Run state, which is sent back to continue. */
  function pickOption(option: TechnologyOption) {
    if (state.run) continueRun({ ...state.run, picked_option: option });
  }

  /** Human Gate: the chosen Candidate goes into the Run state, which is sent back to continue. */
  function chooseCandidate(candidateId: string) {
    if (state.run) continueRun({ ...state.run, candidate_to_interview: candidateId });
  }

  /** Interview Human Gate: scores stay in the browser's Run state until the user decides. */
  function scoreAnswer(questionIndex: number, score: InterviewScore) {
    dispatch({ type: "scored", questionIndex, score });
  }

  /** After a failure: re-run from the Run state, which keeps every finished agent's work. */
  function tryAgain() {
    if (state.run) continueRun(state.run);
  }

  function startOver() {
    abortRef.current?.abort();
    dispatch({ type: "reset" });
  }

  const { status, run, humanGate, sidePanel, error } = state;
  const chosenCandidate =
    run?.ranked_candidates?.find((entry) => entry.candidate.id === run.candidate_to_interview) ??
    null;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-200 px-6 py-4">
        <h1 className="text-xl font-semibold">Brief-to-Hire</h1>
        <p className="text-sm text-slate-600">
          From a client Brief to a staffed role, with a team of AI agents.
        </p>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {run === null ? (
            <BriefForm onSubmit={startRun} />
          ) : (
            <>
              <details className="rounded-md border border-slate-200 p-3 text-sm">
                <summary className="cursor-pointer font-medium">The Brief</summary>
                <p className="mt-2 whitespace-pre-wrap text-slate-700">{run.brief.text}</p>
              </details>

              {run.project_reading && <ProjectReadingView reading={run.project_reading} />}

              {run.technology_options && (
                <TechnologyOptionsView
                  options={run.technology_options}
                  picked={run.picked_option}
                  canPick={status === "stopped" && humanGate?.kind === "pick_technology_option"}
                  onPick={pickOption}
                />
              )}

              {run.technology_plan && <TechnologyPlanView plan={run.technology_plan} />}

              {run.bench_match && run.technology_plan && (
                <BenchMatchView
                  benchMatch={run.bench_match}
                  focusRole={run.technology_plan.focus_role}
                />
              )}

              {run.ranked_candidates && (
                <CandidateRankingView
                  ranked={run.ranked_candidates}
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
                  scores={run.interview_scores}
                  canScore={status === "stopped" && humanGate?.kind === "interview"}
                  onScore={scoreAnswer}
                />
              )}

              {error && (
                <div role="alert" className="flex items-center justify-between gap-3 rounded-md bg-red-50 p-3 text-sm text-red-800">
                  <span>{error}</span>
                  {status === "failed" && (
                    <button
                      type="button"
                      onClick={tryAgain}
                      className="shrink-0 rounded-md border border-red-300 bg-white px-3 py-1 font-medium hover:bg-red-100"
                    >
                      Try again
                    </button>
                  )}
                </div>
              )}

              {status !== "running" && (
                <button
                  type="button"
                  onClick={startOver}
                  className="text-sm text-slate-600 underline hover:text-slate-900"
                >
                  Start over with a new Brief
                </button>
              )}
            </>
          )}
        </div>

        <SidePanel events={sidePanel} running={status === "running"} waitingFor={humanGate?.prompt ?? null} />
      </main>
    </div>
  );
}
