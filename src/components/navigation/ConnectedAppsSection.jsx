import { MinimalCarousel } from "../ui/MinimalCarousel";
import { CONNECTED_APPS_CARDS, SHOW_APPS_ON_HOME_PAGE } from "./connectedApps";

// The home page is DigiMess itself, so it only links to the other apps.
const OTHER_APPS = CONNECTED_APPS_CARDS.filter((card) => card.href !== "/");

/**
 * Cards on the home page that lead to the other apps. Includes the divider
 * below them, so that hiding the section does not leave two in a row.
 */
const ConnectedAppsSection = () => {
	if (!SHOW_APPS_ON_HOME_PAGE) return null;

	return (
		<>
			<nav
				aria-label="More apps"
				className="w-full max-w-7xl mx-auto px-4 py-4 sm:py-6"
			>
				<MinimalCarousel
					cards={OTHER_APPS}
					className="max-w-md sm:max-w-2xl mx-auto"
				/>
			</nav>
			<div className="w-full max-w-7xl mx-auto px-4">
				<div className="border-t border-border my-4 sm:my-10"></div>
			</div>
		</>
	);
};

export default ConnectedAppsSection;
