import { Component } from "react";

const loadErrorMessage = () =>
	navigator.onLine === false
		? "This part isn't saved on your device yet. Connect to the internet and reload."
		: "Something went wrong while loading this. Reloading usually fixes it.";

/** Replaces a page that failed to load or crashed. */
export const PageError = () => (
	<div
		className="flex flex-col items-center justify-center py-32 px-4 text-center"
		role="alert"
	>
		<p className="text-xl font-semibold text-fg mb-2">Could not load this page</p>
		<p className="text-muted mb-8 max-w-md">{loadErrorMessage()}</p>
		<button onClick={() => window.location.reload()} className="btn-primary">
			Reload
		</button>
	</div>
);

/** Replaces a modal that failed to load, so the page behind it keeps working. */
export const ModalError = ({ onClose }) => (
	<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
		<div
			className="bg-bg border border-border rounded-xl shadow-2xl p-6 w-full max-w-md mx-4"
			role="alertdialog"
			aria-label="Could not open this"
		>
			<p className="text-lg font-semibold text-fg mb-2">Could not open this</p>
			<p className="text-muted">{loadErrorMessage()}</p>
			<div className="flex justify-end gap-3 mt-6">
				<button onClick={onClose} className="btn-secondary">
					Close
				</button>
				<button onClick={() => window.location.reload()} className="btn-primary">
					Reload
				</button>
			</div>
		</div>
	</div>
);

/**
 * Contains render errors, including lazy chunks that could not be loaded.
 * Changing `resetKey` clears the error and tries the children again.
 */
export default class ErrorBoundary extends Component {
	state = { hasError: false };

	static getDerivedStateFromError() {
		return { hasError: true };
	}

	componentDidUpdate(prevProps) {
		if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
			this.setState({ hasError: false });
		}
	}

	render() {
		return this.state.hasError ? this.props.fallback : this.props.children;
	}
}
