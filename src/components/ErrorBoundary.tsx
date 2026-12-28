import { Component, type ErrorInfo, type ReactNode } from "react";

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Lỗi render được đánh dấu qua DOM [data-render-error] theo CONTRACT.md.
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return <div data-render-error="" className="genui-render-error" />;
    }
    return this.props.children;
  }
}
