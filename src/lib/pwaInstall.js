let deferredPrompt = null;
const listeners = new Set();

const emit = () => {
	for (const listener of listeners) {
		listener();
	}
};

// Register at module load so we do not miss beforeinstallprompt when the
// install UI is rendered from a lazily-loaded route.
if (typeof window !== "undefined") {
	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault();
		deferredPrompt = event;
		emit();
	});

	window.addEventListener("appinstalled", () => {
		deferredPrompt = null;
		emit();
	});
}

export const getDeferredPwaPrompt = () => deferredPrompt;

export const clearDeferredPwaPrompt = () => {
	deferredPrompt = null;
	emit();
};

export const subscribeToPwaInstall = (listener) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

/**
 * Shows the browser's install prompt.
 * Browsers only allow prompt() during a user gesture (click), so call this
 * synchronously from a click handler: prompt() runs before the first await.
 * Resolves to "accepted" | "dismissed" | "unavailable" | "error".
 * On "error" the deferred prompt is kept so the install CTA stays usable.
 */
export const promptPwaInstall = async () => {
	const promptEvent = deferredPrompt;
	if (!promptEvent) return "unavailable";

	let promptCall;
	try {
		promptCall = promptEvent.prompt();
	} catch (error) {
		console.error("PWA install prompt failed:", error);
		return "error";
	}

	try {
		await promptCall;
		const choice = await promptEvent.userChoice;
		// A prompt event can be used only once.
		clearDeferredPwaPrompt();
		return choice?.outcome === "accepted" ? "accepted" : "dismissed";
	} catch (error) {
		console.error("PWA install prompt failed:", error);
		return "error";
	}
};

// --- iOS fallback ---
// iOS has no beforeinstallprompt: users must use Share -> "Add to Home Screen".
// A Safari tab cannot tell whether the app is already on the home screen (and
// the installed app's storage is separate from Safari's), so the hint can only
// be hidden inside the installed app (navigator.standalone) or once dismissed.

export const IOS_HINT_DISMISSED_KEY = "pwaIosHintDismissed";

export const isIosDevice = () => {
	if (typeof navigator === "undefined") return false;
	const ua = navigator.userAgent || "";
	if (/iPad|iPhone|iPod/.test(ua)) return true;
	// iPadOS 13+ reports itself as a Mac; touch support gives it away.
	return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
};

export const isIosHintDismissed = () => {
	try {
		return localStorage.getItem(IOS_HINT_DISMISSED_KEY) === "true";
	} catch {
		return false;
	}
};

export const dismissIosHint = () => {
	try {
		localStorage.setItem(IOS_HINT_DISMISSED_KEY, "true");
	} catch {
		// ignore (e.g. storage disabled)
	}
};

// --- "?install=1" intent (links that should land on "Add to Homescreen") ---

const INSTALL_PARAM = "install";

export const hasInstallIntent = () => {
	if (typeof window === "undefined") return false;
	return (
		new URLSearchParams(window.location.search).get(INSTALL_PARAM) === "1"
	);
};

export const clearInstallIntent = () => {
	if (typeof window === "undefined") return;
	try {
		const url = new URL(window.location.href);
		if (!url.searchParams.has(INSTALL_PARAM)) return;
		url.searchParams.delete(INSTALL_PARAM);
		// Keep history.state: react-router stores its navigation state there.
		window.history.replaceState(
			window.history.state,
			"",
			`${url.pathname}${url.search}${url.hash}`,
		);
	} catch {
		// ignore
	}
};
