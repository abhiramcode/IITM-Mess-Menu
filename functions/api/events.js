/**
 * GET /api/events: read-only list of campus events for DigiEvents.
 *
 * Sits between the browser and Supabase so that database reads do not grow
 * with page views. Each Cloudflare data centre keeps one copy and refreshes it
 * at most every 30 minutes. If Supabase is down or paused, the last good copy
 * is served instead, for as long as Cloudflare still holds it.
 *
 * Success: 200 { events, fetchedAt, stale }
 * Failure: 503 { message }, which is different from an empty `events` list.
 */

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const FRESH_FOR = 30 * MINUTE;
// After a failed refresh, serve the old copy for this long before trying again,
// so visitors do not all wait for a database that is down.
const RETRY_AFTER = 1 * MINUTE;
const KEEP_FOR_SECONDS = 7 * 24 * 60 * 60;
const SUPABASE_TIMEOUT = 5000;

// How long an event stays in the response after it is over ("Finished" tab).
const FINISHED_FOR = 14 * DAY;
const MAX_ROWS = 500;

// Named on purpose: the table also has internal columns.
const COLUMNS = [
	"id",
	"category",
	"title",
	"description",
	"venue",
	"start_date",
	"end_date",
	"start_time",
	"end_time",
	"schedule_note",
	"deadline_date",
	"deadline_time",
	"links",
	"speaker",
	"perks",
	"audience",
	"display_until",
	"received_at",
	"updated_at",
].join(",");

const jsonResponse = (body, status = 200, headers = {}) =>
	new Response(JSON.stringify(body), {
		status,
		headers: {
			"Content-Type": "application/json",
			// The page keeps its own copy, so a second browser cache would only
			// add to the delay before new events appear.
			"Cache-Control": "no-store",
			...headers,
		},
	});

const fetchEvents = async (env) => {
	const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env;
	if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
		throw new Error("SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not configured.");
	}
	if (SUPABASE_PUBLISHABLE_KEY.startsWith("sb_secret_")) {
		throw new Error("Refusing to use a Supabase secret key. Use the publishable key.");
	}

	const url = new URL("/rest/v1/events", SUPABASE_URL);
	url.searchParams.set("select", COLUMNS);
	url.searchParams.set(
		"display_until",
		`gt.${new Date(Date.now() - FINISHED_FOR).toISOString()}`,
	);
	// Latest first, so the row limit could only ever drop finished events.
	url.searchParams.set("order", "display_until.desc");
	url.searchParams.set("limit", String(MAX_ROWS));

	const response = await fetch(url, {
		headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Accept: "application/json" },
		signal: AbortSignal.timeout(SUPABASE_TIMEOUT),
	});
	if (!response.ok) {
		throw new Error(`Supabase responded with status ${response.status}.`);
	}

	const events = await response.json();
	if (!Array.isArray(events)) {
		throw new Error("Supabase returned an unexpected response.");
	}
	return events;
};

// `refreshAt` is when the copy should next be checked against Supabase.
const saveCopy = async (cache, cacheKey, copy) => {
	try {
		await cache.put(
			cacheKey,
			jsonResponse(copy, 200, {
				"Cache-Control": `public, max-age=${KEEP_FOR_SECONDS}`,
			}),
		);
	} catch (error) {
		console.error("Could not cache events:", error);
	}
};

const readCopy = async (cache, cacheKey) => {
	try {
		const cached = await cache.match(cacheKey);
		return cached ? await cached.json() : null;
	} catch (error) {
		console.error("Could not read cached events:", error);
		return null;
	}
};

export async function onRequest({ request, env = {}, waitUntil }) {
	if (request.method !== "GET") {
		return jsonResponse({ message: "Method Not Allowed" }, 405, { Allow: "GET" });
	}

	const cache = caches.default;
	// Built without the visitor's query string, so adding one cannot bypass the
	// cache. Change the version when the shape of the saved copy changes.
	const cacheKey = new URL("/api/events?copy=v1", request.url).href;

	const copy = await readCopy(cache, cacheKey);
	if (copy && Date.now() < copy.refreshAt) {
		const { events, fetchedAt, stale } = copy;
		return jsonResponse({ events, fetchedAt, stale });
	}

	try {
		const events = await fetchEvents(env);
		const now = Date.now();
		const fetchedAt = new Date(now).toISOString();
		waitUntil(
			saveCopy(cache, cacheKey, {
				events,
				fetchedAt,
				stale: false,
				refreshAt: now + FRESH_FOR,
			}),
		);
		return jsonResponse({ events, fetchedAt, stale: false });
	} catch (error) {
		console.error("Could not refresh events:", error);
		if (!copy) {
			return jsonResponse({ message: "Could not load events" }, 503);
		}

		const { events, fetchedAt } = copy;
		waitUntil(
			saveCopy(cache, cacheKey, {
				events,
				fetchedAt,
				stale: true,
				refreshAt: Date.now() + RETRY_AFTER,
			}),
		);
		return jsonResponse({ events, fetchedAt, stale: true });
	}
}
