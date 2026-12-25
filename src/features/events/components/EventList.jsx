import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarX2, CloudOff } from "lucide-react";
import PillTabs from "../../../components/ui/PillTabs";
import { formatMoment, isFinished } from "../utils/eventFormat";
import EventCard from "./EventCard";

const CURRENT = "Current";
const FINISHED = "Finished";
const STATUS_TABS = [CURRENT, FINISHED];

const ALL = "All";
const CATEGORY_TABS = {
	event: "Events",
	opportunity: "Opportunities",
	deadline: "Deadlines",
	notice: "Notices",
};

/** The current time, updated every minute so that events end on time. */
const useNow = () => {
	const [now, setNow] = useState(Date.now);
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 60 * 1000);
		return () => clearInterval(timer);
	}, []);
	return now;
};

function Message({ icon: Icon, title, text, onRetry }) {
	return (
		<div className="text-center py-16 px-4 text-muted" role="status">
			<Icon size={40} className="mx-auto mb-3 opacity-40" aria-hidden="true" />
			<p className="font-medium text-fg">{title}</p>
			{text && <p className="text-sm mt-1">{text}</p>}
			{onRetry && (
				<button onClick={onRetry} className="btn-primary mt-5">
					Try again
				</button>
			)}
		</div>
	);
}

function LoadingCards() {
	return (
		<div className="flex flex-col gap-3" role="status" aria-label="Loading events">
			{[1, 2, 3, 4].map((key) => (
				<div
					key={key}
					className="h-28 rounded-2xl border border-border bg-input-bg animate-pulse"
				/>
			))}
		</div>
	);
}

/**
 * The event list with its filters. The open event is in the URL
 * (/events/:eventId), so any event can be shared as a link.
 */
export default function EventList({ eventId, copy, isLoading, hasError, onRetry }) {
	const navigate = useNavigate();
	const now = useNow();
	const [chosenTab, setChosenTab] = useState(null);
	const [chosenCategory, setChosenCategory] = useState(ALL);

	const { current, finished } = useMemo(() => {
		const byEnd = [...(copy?.events ?? [])].sort(
			(a, b) => Date.parse(a.display_until) - Date.parse(b.display_until),
		);
		return {
			current: byEnd.filter((event) => !isFinished(event, now)),
			finished: byEnd.filter((event) => isFinished(event, now)).reverse(),
		};
	}, [copy, now]);

	const isLinkedFinished = finished.some((event) => String(event.id) === eventId);
	const isLinkedKnown =
		isLinkedFinished || current.some((event) => String(event.id) === eventId);

	// Until the visitor picks a tab, a shared link decides which one is open.
	const activeTab = chosenTab ?? (isLinkedFinished ? FINISHED : CURRENT);
	const tabEvents = activeTab === FINISHED ? finished : current;

	const categories = [
		ALL,
		...Object.keys(CATEGORY_TABS)
			.filter((category) => tabEvents.some((event) => event.category === category))
			.map((category) => CATEGORY_TABS[category]),
	];
	const activeCategory = categories.includes(chosenCategory) ? chosenCategory : ALL;
	const visibleEvents =
		activeCategory === ALL
			? tabEvents
			: tabEvents.filter((event) => CATEGORY_TABS[event.category] === activeCategory);

	// Bring the event of a shared link into view, once.
	const listRef = useRef(null);
	const linkedIdToShow = useRef(eventId);
	useEffect(() => {
		if (!linkedIdToShow.current || !isLinkedKnown) return;
		listRef.current
			?.querySelector('[data-linked="true"]')
			?.scrollIntoView({ block: "nearest" });
		linkedIdToShow.current = null;
	}, [isLinkedKnown]);

	// Replace, so that Back leaves the page instead of replaying every tap.
	const openEvent = (id) =>
		navigate(id ? `/events/${id}` : "/events", { replace: true });

	const handleToggle = (id) => {
		setChosenTab(activeTab);
		openEvent(String(id) === eventId ? null : id);
	};
	const handleTabChange = (tab) => {
		setChosenTab(tab);
		if (eventId) openEvent(null);
	};
	const handleCategoryChange = (category) => {
		setChosenCategory(category);
		if (eventId) openEvent(null);
	};

	const renderList = () => {
		if (!copy) {
			if (isLoading) return <LoadingCards />;
			return (
				<Message
					icon={CloudOff}
					title="Could not load events"
					text={
						navigator.onLine === false
							? "You are offline. Events will appear once you connect."
							: "Please try again in a little while."
					}
					onRetry={onRetry}
				/>
			);
		}
		if (visibleEvents.length === 0) {
			return (
				<Message
					icon={CalendarX2}
					title={activeTab === FINISHED ? "No finished events" : "No current events"}
					text={
						activeTab === FINISHED
							? "Events that ended in the last 14 days appear here."
							: "New ones are added once or twice a day."
					}
				/>
			);
		}
		return (
			<div className="flex flex-col gap-3">
				{visibleEvents.map((event) => {
					const isExpanded = String(event.id) === eventId;
					return (
						<div key={event.id} data-linked={isExpanded}>
							<EventCard
								event={event}
								now={now}
								isOver={activeTab === FINISHED}
								isExpanded={isExpanded}
								onToggle={() => handleToggle(event.id)}
							/>
						</div>
					);
				})}
			</div>
		);
	};

	const isOldCopy = copy && !isLoading && (hasError || copy.stale);
	const isLinkMissing = eventId && copy && !isLoading && !isLinkedKnown;

	return (
		<div className="flex flex-col h-full overflow-hidden">
			{/* Both filters are at the top: the floating menu covers the bottom right. */}
			<div className="shrink-0 border-b border-border px-2 sm:px-4 py-1 sm:py-2">
				<PillTabs
					items={STATUS_TABS}
					active={activeTab}
					onChange={handleTabChange}
					center
				/>
				{categories.length > 2 && (
					<PillTabs
						items={categories}
						active={activeCategory}
						onChange={handleCategoryChange}
					/>
				)}
			</div>

			<div
				ref={listRef}
				className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2 sm:px-4 py-3 sm:py-4"
			>
				{isOldCopy && (
					<div
						className="alert alert-warning mb-3 flex items-center justify-between gap-3"
						role="status"
					>
						<span>Saved copy from {formatMoment(copy.fetchedAt, now)}</span>
						<button
							onClick={onRetry}
							className="font-semibold underline underline-offset-2 shrink-0"
						>
							Refresh
						</button>
					</div>
				)}
				{isLinkMissing && (
					<div className="alert alert-info mb-3" role="status">
						{isOldCopy
							? "The event in this link is not in your saved copy. Refresh to look for it."
							: "The event in this link is no longer available. It may have ended or been withdrawn."}
					</div>
				)}

				{renderList()}

				{copy && (
					<p className="text-xs text-muted text-center mt-5 px-4">
						Collected automatically. Please check the original email before relying on
						dates.
						{!isOldCopy && ` Last checked ${formatMoment(copy.fetchedAt, now)}.`}
					</p>
				)}
			</div>

		</div>
	);
}
