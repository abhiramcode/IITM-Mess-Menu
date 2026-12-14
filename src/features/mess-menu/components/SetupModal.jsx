import React, { useState } from "react";
import { getContextForDate } from "../api/menuApi";
import { APP_NAME } from "../api/constants";
import MessMenuPicker from "./MessMenuPicker";
import {
	findMess,
	getMenuLabel,
	getSelectableMesses,
	resolveMessSelection,
} from "../utils/messSelection";

/**
 * `prefilledPreference` is { mess, menu } (mess may be null for users who set
 * their preference before messes were introduced).
 */
const SetupModal = ({ onSave, context, prefilledPreference }) => {
	const currentContext = getContextForDate(new Date());
	const currentCycleName = currentContext?.cycleName || "";
	const messes = currentContext?.messes || [];

	const prefilledMess = findMess(
		getSelectableMesses(messes),
		prefilledPreference?.mess,
	);
	// Without a known mess there is nothing meaningful to confirm, so go straight to picking.
	const [isChanging, setIsChanging] = useState(() => !prefilledMess);
	const [selection, setSelection] = useState(() =>
		resolveMessSelection(messes, prefilledPreference || {}),
	);

	const handleSave = () => {
		onSave(currentCycleName, selection.menu, selection.mess);
	};

	const prefilledLabel = prefilledMess
		? `${prefilledMess.label} (${getMenuLabel(prefilledPreference?.menu)})`
		: getMenuLabel(prefilledPreference?.menu);

	// UI for the confirmation prompt when a preference already exists for a new cycle
	if (context === "confirmNewCycle") {
		return (
			<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
				<div className="bg-bg border border-border rounded-xl shadow-2xl p-6 w-full max-w-md mx-4 relative">
					<h2 className="text-2xl font-bold text-fg m-0 mb-2">
						Welcome to the New Cycle!
					</h2>

					{!isChanging ? (
						<>
							<p className="text-muted mb-6">
								The new "{currentCycleName}" cycle has begun. We see you've
								already set your preference to
								<strong className="text-primary mx-1">{prefilledLabel}</strong>
								. Is this correct?
							</p>
							<div className="flex justify-between gap-3 mt-6">
								<button
									onClick={() => setIsChanging(true)}
									className="btn-secondary"
								>
									Change
								</button>
								<button onClick={handleSave} className="btn-primary">
									Yes, Confirm
								</button>
							</div>
						</>
					) : (
						<>
							<p className="text-muted mb-6">
								Please select your mess for the "{currentCycleName}" cycle.
							</p>
							<MessMenuPicker
								messes={messes}
								value={selection}
								onChange={setSelection}
								idPrefix="setup-change"
							/>
							<div className="flex justify-between gap-3 mt-6">
								{prefilledMess && (
									<button
										onClick={() => setIsChanging(false)}
										className="btn-secondary"
									>
										Cancel
									</button>
								)}
								<button
									onClick={handleSave}
									disabled={!selection.menu}
									className="btn-primary ml-auto"
								>
									Save Change
								</button>
							</div>
						</>
					)}
				</div>
			</div>
		);
	}

	// Standard UI for initial setup and new cycle prompts where no preference exists
	const content = {
		initialSetup: {
			title: `Welcome to ${APP_NAME}`,
			description: `To get started, please select your mess for the current cycle: "${currentCycleName}".`,
			buttonText: "Save & Continue",
		},
		newCyclePrompt: {
			title: "Welcome to the New Cycle!",
			description: `The menu has been updated for the "${currentCycleName}" cycle. Please select your mess.`,
			buttonText: "Confirm & Save",
		},
	};

	const { title, description, buttonText } = content[context] || {};

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
			<div className="bg-bg border border-border rounded-xl shadow-2xl p-6 w-full max-w-md mx-4 relative">
				<h2 className="text-2xl font-bold text-fg m-0 mb-2">{title}</h2>
				<p className="text-muted mb-6">{description}</p>
				<MessMenuPicker
					messes={messes}
					value={selection}
					onChange={setSelection}
					idPrefix="setup"
				/>
				<button
					onClick={handleSave}
					disabled={!selection.menu}
					className="btn-primary w-full mt-6"
				>
					{buttonText}
				</button>
			</div>
		</div>
	);
};

export default SetupModal;
