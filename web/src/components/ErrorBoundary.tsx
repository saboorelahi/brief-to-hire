import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { crashed: boolean };

/**
 * If the page itself crashes, show a message and a way back instead of a blank screen. The
 * Run can't be recovered (nothing is saved), so the button starts a New Run.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { crashed: false };

  static getDerivedStateFromError(): State {
    return { crashed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("The page crashed", error, info.componentStack);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <div className="mx-auto max-w-xl p-6 text-slate-900">
        <h1 className="text-xl font-semibold">Brief-to-Hire</h1>
        <div role="alert" className="mt-4 rounded-md bg-red-50 p-4 text-sm text-red-800">
          Something went wrong on this page, and this Run can't continue. Sorry about that.
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          New Run
        </button>
      </div>
    );
  }
}
