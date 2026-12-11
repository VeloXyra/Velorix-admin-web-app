import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('Velorix Admin ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAFAFA] dark:bg-black text-neutral-950 dark:text-[#EDEDED]">
          <div className="max-w-lg w-full border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 bg-white dark:bg-[#0A0A0A]">
            <h2 className="text-lg font-semibold mb-2">Session Sync Interrupted</h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4 break-words">
              {this.state.message || 'An unexpected error occurred while syncing Velorix Admin data.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors"
            >
              Reload Console
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
