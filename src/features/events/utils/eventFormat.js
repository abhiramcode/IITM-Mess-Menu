/**
 * Formatting helpers for event rows.
 *
 * `*_date` and `*_time` columns are Indian time without a zone. Never pass them
 * to `new Date()` directly: it would shift the day for some visitors.
 * `display_until`, `received_at` and `fetchedAt` do carry a zone.
 */

const INDIA = "Asia/Kolkata";

/** Today in India as "YYYY-MM-DD", so dates can be compared as strings. */
export const todayInIndia = (now = Date.now()) =>
	new Date(now).toLocaleDateString("en-CA", { timeZone: INDIA });

const nextDay = (date) => {
	const day = new Date(`${date}T00:00:00Z`);
	day.setUTCDate(day.getUTCDate() + 1);
	return day.toISOString().slice(0, 10);
};

/**
 * "2026-12-25" -> "Fri, 25 Dec", or "Today, 25 Dec" and "Tomorrow, 25 Dec".
 * The year is added when it is not this year.
 */
export const formatDate = (date, now = Date.now()) => {
	const today = todayInIndia(now);
	const relative =
		date === today ? "Today" : date === nextDay(today) ? "Tomorrow" : null;
	const isThisYear = date.slice(0, 4) === today.slice(0, 4);

	const formatted = new Intl.DateTimeFormat("en-IN", {
		...(relative ? {} : { weekday: "short" }),
		day: "numeric",
		month: "short",
		...(isThisYear ? {} : { year: "numeric" }),
		timeZone: "UTC",
	}).format(new Date(`${date}T00:00:00Z`));
	return relative ? `${relative}, ${formatted}` : formatted;
};

/** Puts words before a formatted date: "Apply by tomorrow, 26 Dec". */
export const withPrefix = (prefix, text) =>
	`${prefix} ${text.replace(/^(Today|Tomorrow)/, (word) => word.toLowerCase())}`;

/** "18:15:00" -> "6:15 PM" */
export const formatTime = (time) => {
	const [hours, minutes] = time.split(":").map(Number);
	return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
};

/** A timestamp with a zone -> "3:40 PM", or "Thu, 24 Dec, 3:40 PM" if not today. */
export const formatMoment = (timestamp, now = Date.now()) => {
	const moment = new Date(timestamp);
	const time = formatTime(
		moment.toLocaleTimeString("en-GB", { timeZone: INDIA, hourCycle: "h23" }),
	);
	const date = todayInIndia(moment);
	return date === todayInIndia(now) ? time : `${formatDate(date, now)}, ${time}`;
};

const joinDateTime = (date, time, now) =>
	[date && formatDate(date, now), time && formatTime(time)]
		.filter(Boolean)
		.join(", ");

/** When it takes place, or null if the email did not say. */
export const formatWhen = (event, now = Date.now()) => {
	const { start_date, end_date, start_time, end_time } = event;
	const start = joinDateTime(start_date, start_time, now);
	const isLaterDay = end_date && end_date !== start_date;
	const end = joinDateTime(isLaterDay ? end_date : null, end_time, now);

	if (start && end) {
		// "Today – 8:00 PM" would read oddly without a start time.
		return isLaterDay || start_time ? `${start} – ${end}` : `${start}, until ${end}`;
	}
	if (end) return withPrefix("Until", end);
	return start || null;
};

/** The last moment to apply, register or submit, or null. */
export const formatDeadline = (event, now = Date.now()) =>
	event.deadline_date
		? joinDateTime(event.deadline_date, event.deadline_time, now)
		: null;

export const isDeadlinePassed = (event, now = Date.now()) => {
	if (!event.deadline_date) return false;
	const end = `${event.deadline_date}T${event.deadline_time ?? "23:59:59"}+05:30`;
	return Date.parse(end) < now;
};

export const isFinished = (event, now = Date.now()) =>
	Date.parse(event.display_until) <= now;

const CANCELLED_PREFIX = /^cancelled:\s*/i;
export const isCancelled = (event) => CANCELLED_PREFIX.test(event.title);
export const getTitle = (event) => event.title.replace(CANCELLED_PREFIX, "");

/** Links come from emails, so only http(s) ones may become clickable. */
export const safeLink = (raw) => {
	try {
		const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
		if (url.protocol !== "https:" && url.protocol !== "http:") return null;
		return { href: url.href, label: url.hostname.replace(/^www\./, "") };
	} catch {
		return null;
	}
};
