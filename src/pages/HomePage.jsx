import React, { useMemo, useState } from "react";
import { SkeletonTheme } from "react-loading-skeleton";

import { getContextForDate } from "../features/mess-menu/api/menuApi";
import {
	completeSetup,
	getMessPreferenceForCycle,
	getPreferenceForCycle,
	isSetupComplete,
	setPreferenceForCycle,
	updateLastSeenCycle,
} from "../features/mess-menu/utils/weekManager";

import MenuExplorer from "../features/mess-menu/components/MenuExplorer";
import MessDirectory from "../features/mess-menu/components/MessDirectory";
import SetupModal from "../features/mess-menu/components/SetupModal";
import TodaysMenu from "../features/mess-menu/components/TodaysMenu";
import ConnectedAppsSection from "../components/navigation/ConnectedAppsSection";
import PwaInstallButton from "../components/ui/PwaInstallButton";
import {
	clearInstallIntent,
	getDeferredPwaPrompt,
	hasInstallIntent,
	promptPwaInstall,
} from "../lib/pwaInstall";

/**
 * The Home Page — the main Mess Menu experience.
 * Handles cycle detection, onboarding, and renders TodaysMenu + MenuExplorer.
 */
const HomePage = ({ onOpenSettings, onOpenFeedback }) => {
	const [modalToShow, setModalToShow] = useState(null); // 'initialSetup', 'newCyclePrompt', 'confirmNewCycle'
	const [prefilledPreference, setPrefilledPreference] = useState(null);

	const skeletonThemeLight = {
		baseColor: "#f9fafb",
		highlightColor: "#e5e7eb",
	};
	const skeletonThemeDark = { baseColor: "#1f2937", highlightColor: "#374151" };

	// This effect runs once on startup to determine if a modal should be shown.
	useMemo(() => {
		const setupDone = isSetupComplete();
		if (!setupDone) {
			setModalToShow("initialSetup");
			return;
		}

		const todayContext = getContextForDate(new Date());
		const lastSeenCycle = localStorage.getItem("lastSeenCycleName");
		const currentCycleName = todayContext?.cycleName;

		if (currentCycleName && currentCycleName !== lastSeenCycle) {
			const preferenceForNewCycle = getPreferenceForCycle(currentCycleName);

			if (preferenceForNewCycle) {
				// A preference exists for the new cycle, so show the confirmation prompt.
				setModalToShow("confirmNewCycle");
				setPrefilledPreference({
					mess: getMessPreferenceForCycle(currentCycleName),
					menu: preferenceForNewCycle,
				});
			} else {
				// No preference exists, show the standard "new cycle" prompt.
				setModalToShow("newCyclePrompt");
			}
		}
	}, []);

	const handleOnboardingSave = async (cycleName, category, messId) => {
		// For initial setup, we also need to set the completion flag.
		if (modalToShow === "initialSetup") {
			completeSetup(cycleName, category, messId);
		}

		// For all onboarding flows, we save the preference and update the "last seen" stamp.
		setPreferenceForCycle(cycleName, category, messId);
		updateLastSeenCycle(cycleName);

		// The modal stays open until the reload, so PwaInstallButton's landing
		// (gated on !modalToShow) cannot consume ?install=1 while the prompt is up.

		// "/?install=1": the save click is a user gesture, which browsers require
		// for the install prompt, so show it right after menu selection.
		// prompt() runs synchronously inside promptPwaInstall, within this click.
		if (hasInstallIntent() && getDeferredPwaPrompt()) {
			const outcome = await promptPwaInstall();
			// On "error" keep ?install=1 so the reload still lands on the CTA.
			if (outcome !== "error") clearInstallIntent();
		}
		// Otherwise ?install=1 survives the reload and PwaInstallButton lands on
		// the CTA once the browser offers installation.
		window.location.reload();
	};

	return (
		<SkeletonTheme
			{...(document.documentElement.classList.contains("dark")
				? skeletonThemeDark
				: skeletonThemeLight)}
		>
			{(modalToShow === "initialSetup" ||
				modalToShow === "newCyclePrompt" ||
				modalToShow === "confirmNewCycle") && (
					<SetupModal
						onSave={handleOnboardingSave}
						context={modalToShow}
						prefilledPreference={prefilledPreference}
					/>
				)}

			{isSetupComplete() ? (
				<>
					<TodaysMenu
						onOpenSettings={onOpenSettings}
						onOpenFeedback={onOpenFeedback}
					/>
					{/* Hold the ?install=1 landing while a setup modal is open: its save click shows the prompt. */}
					<PwaInstallButton landOnIntent={!modalToShow} />
					<div className="w-full max-w-7xl mx-auto px-4">
						<div className="border-t border-border my-4 sm:my-10"></div>
					</div>
					<ConnectedAppsSection />
					<MessDirectory />
					<div className="w-full max-w-7xl mx-auto px-4">
						<div className="border-t border-border my-4 sm:my-10"></div>
					</div>
					<MenuExplorer />
				</>
			) : (
				<div className="text-center py-20 text-muted">
					<p>Please complete the initial setup to view the menu.</p>
				</div>
			)}
		</SkeletonTheme>
	);
};

export default HomePage;
