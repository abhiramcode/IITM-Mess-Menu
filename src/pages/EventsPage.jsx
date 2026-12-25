import React from "react";
import { useParams } from "react-router-dom";
import EventList from "../features/events/components/EventList";
import { useEvents } from "../features/events/hooks/useEvents";
import { usePageMeta } from "../hooks/usePageMeta";

/**
 * Events Page: campus events, opportunities, deadlines and notices.
 * Serves both /events and /events/:eventId, which opens one event.
 */
const EventsPage = () => {
	const { eventId } = useParams();
	const { copy, isLoading, hasError, refresh } = useEvents();
	usePageMeta("DigiEvents | IIT Madras Events", "/events");

	return (
		<div className="w-full max-w-4xl mx-auto px-4 flex flex-col" style={{ height: "calc(100dvh - 120px)" }}>
			{/* Header */}
			<div className="pt-6 sm:pt-8 pb-4 sm:pb-6">
				<h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
					Events
				</h1>
				<p className="text-sm sm:text-base text-muted mt-1">
					Stay updated with what's happening on campus
				</p>
			</div>

			{/* Event List + Filters */}
			<div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-border bg-bg overflow-hidden shadow-sm">
				<EventList
					eventId={eventId}
					copy={copy}
					isLoading={isLoading}
					hasError={hasError}
					onRetry={refresh}
				/>
			</div>

			{/* Bottom spacer for floating menu */}
			<div className="h-6 sm:h-8 shrink-0" />
		</div>
	);
};

export default EventsPage;
