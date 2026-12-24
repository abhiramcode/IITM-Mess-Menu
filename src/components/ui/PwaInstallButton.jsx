import React, { useEffect, useRef, useState } from "react";
import { Download, PlusSquare, Share } from "lucide-react";
import {
	clearInstallIntent,
	dismissIosHint,
	getDeferredPwaPrompt,
	hasInstallIntent,
	isIosDevice,
	isIosHintDismissed,
	promptPwaInstall,
	subscribeToPwaInstall,
} from "../../lib/pwaInstall";

const DISPLAY_MODE_QUERIES = [
	"(display-mode: standalone)",
	"(display-mode: fullscreen)",
	"(display-mode: minimal-ui)",
];

// Runs after TodaysMenu's own active-meal scrollIntoView (100ms) so that
// scroll does not pull the page back up.
const LAND_DELAY_MS = 600;
const HIGHLIGHT_MS = 4000;

const isRunningAsPwa = () => {
	if (typeof window === "undefined") return false;
	if (window.navigator.standalone === true) return true;
	if (typeof window.matchMedia !== "function") return false;

	return DISPLAY_MODE_QUERIES.some((query) =>
		window.matchMedia(query).matches,
	);
};

/**
 * Shows an install action only when the browser supports the install prompt
 * and the app is not already running as an installed PWA.
 * On iOS (no install prompt) it shows manual Share -> "Add to Home Screen"
 * steps instead, hidden inside the installed app and once dismissed.
 *
 * Arriving via "/?install=1": once the CTA can be shown, the page scrolls to it
 * and highlights it. (The prompt itself needs a click: browsers reject prompt()
 * without a user gesture. HomePage triggers it from the setup modal's save click.)
 * `landOnIntent` lets the parent hold off while a modal is open.
 */
const PwaInstallButton = ({ landOnIntent = true }) => {
	const [isPwa, setIsPwa] = useState(isRunningAsPwa);
	const [canInstall, setCanInstall] = useState(() =>
		Boolean(getDeferredPwaPrompt()),
	);
	const [isHighlighted, setIsHighlighted] = useState(false);
	// iOS: no install prompt, so show manual "Add to Home Screen" steps instead.
	// Read once at mount: the landing removes ?install=1 from the URL later, and
	// an explicit ?install=1 link should show the hint even if it was dismissed.
	const [isIosHintWanted, setIsIosHintWanted] = useState(
		() => isIosDevice() && (hasInstallIntent() || !isIosHintDismissed()),
	);
	const sectionRef = useRef(null);
	const hasLandedRef = useRef(false);

	useEffect(() => {
		const update = () => {
			setIsPwa(isRunningAsPwa());
			setCanInstall(Boolean(getDeferredPwaPrompt()));
		};

		update();
		const unsubscribe = subscribeToPwaInstall(update);

		const mediaQueries =
			typeof window.matchMedia === "function"
				? DISPLAY_MODE_QUERIES.map((query) => window.matchMedia(query))
				: [];

		for (const mediaQuery of mediaQueries) {
			if (mediaQuery.addEventListener) {
				mediaQuery.addEventListener("change", update);
			} else {
				mediaQuery.addListener(update);
			}
		}

		return () => {
			unsubscribe();
			for (const mediaQuery of mediaQueries) {
				if (mediaQuery.removeEventListener) {
					mediaQuery.removeEventListener("change", update);
				} else {
					mediaQuery.removeListener(update);
				}
			}
		};
	}, []);

	// Never shown inside the installed app (isPwa covers iOS navigator.standalone).
	const showIosHint = !isPwa && !canInstall && isIosHintWanted;
	const isVisible = !isPwa && (canInstall || showIosHint);

	// "/?install=1": land on the CTA as soon as it is rendered. If the browser
	// has not offered installation yet, this waits (canInstall flips later).
	useEffect(() => {
		if (!landOnIntent || !isVisible || hasLandedRef.current) return;
		if (!hasInstallIntent()) return;
		hasLandedRef.current = true;

		let highlightTimer;
		const landTimer = setTimeout(() => {
			sectionRef.current?.scrollIntoView({
				behavior: "smooth",
				block: "center",
			});
			setIsHighlighted(true);
			// Landed: drop the param so a reload does not scroll again.
			clearInstallIntent();
			highlightTimer = setTimeout(() => setIsHighlighted(false), HIGHLIGHT_MS);
		}, LAND_DELAY_MS);

		return () => {
			clearTimeout(landTimer);
			clearTimeout(highlightTimer);
			// Effect cleaned up before landing (e.g. StrictMode): allow a retry.
			if (!hasInstallIntent()) return;
			hasLandedRef.current = false;
		};
	}, [landOnIntent, isVisible]);

	if (!isVisible) return null;

	const handleInstall = async () => {
		setIsHighlighted(false);
		await promptPwaInstall();
		setCanInstall(Boolean(getDeferredPwaPrompt()));
	};

	const handleDismissIosHint = () => {
		dismissIosHint();
		setIsIosHintWanted(false);
	};

	const cardClassName = `mx-auto flex w-full max-w-lg flex-col items-center justify-center gap-3 rounded-xl border bg-input-bg/60 px-5 py-4 text-center shadow-sm transition-all duration-500 ${
		isHighlighted
			? "border-primary ring-4 ring-primary/30 scale-[1.02]"
			: "border-border"
	}`;

	if (showIosHint) {
		return (
			<section
				id="install-app"
				ref={sectionRef}
				className="w-full max-w-7xl mx-auto px-4 py-4 sm:py-6 scroll-mt-24"
			>
				<div className={cardClassName}>
					<p className="text-sm text-muted m-0 mt-1">
						Add DigiMess to your home screen for quick, offline-ready access.
					</p>
					<ol className="m-0 p-0 list-none text-sm text-fg space-y-1.5">
						<li className="flex items-center justify-center gap-1.5 flex-wrap">
							<span>1. Tap</span>
							<span className="inline-flex items-center gap-1 font-semibold">
								<Share size={16} className="text-primary" aria-hidden="true" />
								Share
							</span>
							<span>in the browser toolbar</span>
						</li>
						<li className="flex items-center justify-center gap-1.5 flex-wrap">
							<span>2. Choose</span>
							<span className="inline-flex items-center gap-1 font-semibold">
								<PlusSquare size={16} className="text-primary" aria-hidden="true" />
								Add to Home Screen
							</span>
						</li>
					</ol>
					<button
						type="button"
						onClick={handleDismissIosHint}
						className="btn-secondary text-sm"
					>
						Already added / Got it
					</button>
				</div>
			</section>
		);
	}

	return (
		<section
			id="install-app"
			ref={sectionRef}
			className="w-full max-w-7xl mx-auto px-4 py-4 sm:py-6 scroll-mt-24"
		>
			<div className={cardClassName}>
				<div>
					{/* <p className="font-semibold text-fg m-0">Install DigiMess</p> */}
					<p className="text-sm text-muted m-0 mt-1">
						Add it to your home screen for quick, offline-ready access.
					</p>
				</div>
				<button
					type="button"
					onClick={handleInstall}
					className={`btn-primary inline-flex items-center gap-2 ${
						isHighlighted ? "animate-pulse" : ""
					}`}
					aria-label="Install DigiMess as an app"
				>
					<Download size={16} />
					Add to Homescreen
				</button>
			</div>
		</section>
	);
};

export default PwaInstallButton;
