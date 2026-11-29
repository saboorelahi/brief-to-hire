import { CircleAlert } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "./ui";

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
      <main className="mx-auto flex min-h-screen max-w-lg items-center px-4 py-12">
        <div className="w-full space-y-4 rounded-xl border border-hairline bg-paper p-6">
          <h1 className="text-lg font-semibold tracking-[-0.02em] text-ink">Brief-to-Hire</h1>
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-crimson-border bg-crimson-subtle p-4 text-sm text-crimson"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Something went wrong on this page, and this Run can't continue. Sorry about that.
            </span>
          </div>
          <Button variant="primary" onClick={() => window.location.reload()}>
            New Run
          </Button>
        </div>
      </main>
    );
  }
}
