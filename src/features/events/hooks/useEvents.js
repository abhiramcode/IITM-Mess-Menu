import { useCallback, useEffect, useState } from "react";
import { fetchEvents, isFresh, readSavedCopy } from "../api/eventsApi";

/**
 * Shows the saved copy at once and refreshes it when it is old: on opening the
 * page, on returning to the app and on coming back online.
 *
 * `copy` is null until something has loaded. `hasError` means the last refresh
 * failed, in which case `copy` may still hold older events.
 */
export const useEvents = () => {
	const [copy, setCopy] = useState(readSavedCopy);
	const [isLoading, setIsLoading] = useState(() => !isFresh(copy));
	const [hasError, setHasError] = useState(false);

	const refresh = useCallback(async () => {
		setIsLoading(true);
		try {
			setCopy(await fetchEvents());
			setHasError(false);
		} catch (error) {
			console.error("Could not load events:", error);
			setHasError(true);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		const refreshIfOld = () => {
			if (document.visibilityState === "visible" && !isFresh(readSavedCopy())) {
				refresh();
			}
		};

		refreshIfOld();
		document.addEventListener("visibilitychange", refreshIfOld);
		window.addEventListener("online", refreshIfOld);
		return () => {
			document.removeEventListener("visibilitychange", refreshIfOld);
			window.removeEventListener("online", refreshIfOld);
		};
	}, [refresh]);

	return { copy, isLoading, hasError, refresh };
};
