/**
 * Events come from /api/events (functions/api/events.js). The last response is
 * kept in localStorage, which avoids repeat requests and works offline.
 */

const STORAGE_KEY = "digiEventsCopy.v1";
const TIMEOUT = 10 * 1000;
const FRESH_FOR = 10 * 60 * 1000;
// The server could not reach the database, so check again sooner.
const STALE_FRESH_FOR = 60 * 1000;

/** @returns {{ events: object[], fetchedAt: string, stale: boolean, savedAt: number } | null} */
export const readSavedCopy = () => {
	try {
		const copy = JSON.parse(localStorage.getItem(STORAGE_KEY));
		return Array.isArray(copy?.events) ? copy : null;
	} catch {
		return null;
	}
};

export const isFresh = (copy) => {
	if (!copy) return false;
	const age = Date.now() - copy.savedAt;
	// A negative age means the device clock was changed.
	return age >= 0 && age < (copy.stale ? STALE_FRESH_FOR : FRESH_FOR);
};

const requestEvents = async () => {
	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), TIMEOUT);

	try {
		const response = await fetch("/api/events", { signal: controller.signal });
		if (!response.ok) throw new Error(`Events request failed: ${response.status}`);

		const { events, fetchedAt, stale } = await response.json();
		if (!Array.isArray(events)) throw new Error("Unexpected events response");

		const copy = { events, fetchedAt, stale: Boolean(stale), savedAt: Date.now() };
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
		} catch {
			// Storage is full or blocked. The page still works, but not offline.
		}
		return copy;
	} finally {
		clearTimeout(timeoutId);
	}
};

let pendingRequest = null;

/** Loads events from the server. Simultaneous calls share one request. */
export const fetchEvents = () => {
	pendingRequest ??= requestEvents().finally(() => {
		pendingRequest = null;
	});
	return pendingRequest;
};
