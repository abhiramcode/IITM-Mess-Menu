import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
	AlarmClock,
	Briefcase,
	CalendarClock,
	CalendarDays,
	Check,
	ChevronDown,
	ExternalLink,
	Gift,
	ListOrdered,
	MapPin,
	Megaphone,
	Mic,
	Share2,
	Users,
} from "lucide-react";
import { shareLink } from "../../../lib/share";
import {
	formatDeadline,
	formatMoment,
	formatWhen,
	getTitle,
	isCancelled,
	isDeadlinePassed,
	safeLink,
	withPrefix,
} from "../utils/eventFormat";

const CATEGORY_STYLES = {
	event: {
		icon: CalendarDays,
		label: "Event",
		colors: "bg-badge-blue-bg text-badge-blue-fg",
		deadlineLabel: "Register by",
		closedLabel: "Registration closed",
	},
	opportunity: {
		icon: Briefcase,
		label: "Opportunity",
		colors: "bg-badge-green-bg text-badge-green-fg",
		deadlineLabel: "Apply by",
		closedLabel: "Applications closed",
	},
	deadline: {
		icon: AlarmClock,
		label: "Deadline",
		colors: "bg-badge-yellow-bg text-badge-yellow-fg",
		deadlineLabel: "Due",
		closedLabel: "Deadline passed",
	},
	notice: {
		icon: Megaphone,
		label: "Notice",
		colors: "bg-badge-purple-bg text-badge-purple-fg",
		deadlineLabel: "Deadline",
		closedLabel: "Deadline passed",
	},
};

/** The one date shown on the closed card: the one that matters most. */
const getKeyDate = (event, deadlineLabel, now) => {
	const when = formatWhen(event, now);
	const deadline = formatDeadline(event, now);
	const deadlineText = deadline && withPrefix(deadlineLabel, deadline);
	const whenText = when && (event.category === "opportunity" ? withPrefix("Starts", when) : when);

	const isDeadlineFirst =
		event.category === "opportunity" || event.category === "deadline";
	return (
		(isDeadlineFirst ? deadlineText || whenText : whenText || deadlineText) ||
		`Posted ${formatMoment(event.received_at, now)}`
	);
};

function Detail({ icon: Icon, label, children }) {
	if (!children) return null;
	return (
		<div className="flex items-start gap-2 min-w-0">
			<Icon size={15} className="text-primary mt-0.5 shrink-0" />
			<div className="min-w-0">
				<p className="text-xs text-muted font-medium">{label}</p>
				<p className="text-sm text-fg break-words whitespace-pre-line">{children}</p>
			</div>
		</div>
	);
}

function ShareButton({ event }) {
	const [isCopied, setIsCopied] = useState(false);
	const resetTimer = useRef(null);
	useEffect(() => () => clearTimeout(resetTimer.current), []);

	const handleShare = async () => {
		const result = await shareLink({
			title: event.title,
			text: event.title,
			url: `${window.location.origin}/events/${event.id}`,
		});
		if (result !== "copied") return;
		setIsCopied(true);
		clearTimeout(resetTimer.current);
		resetTimer.current = setTimeout(() => setIsCopied(false), 2000);
	};

	return (
		<button
			onClick={handleShare}
			className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 -mr-2 text-xs font-medium text-muted hover:text-fg hover:bg-input-bg transition-colors"
		>
			{isCopied ? <Check size={14} /> : <Share2 size={14} />}
			{isCopied ? "Link copied" : "Share"}
		</button>
	);
}

/**
 * One event. All text comes from emails, so it is only ever rendered as plain
 * text, and links go through safeLink().
 */
export default function EventCard({ event, now, isOver, isExpanded, onToggle }) {
	const style = CATEGORY_STYLES[event.category] ?? CATEGORY_STYLES.notice;
	const Icon = style.icon;
	const isCalledOff = isCancelled(event);
	const isClosed = isDeadlinePassed(event, now);
	const isInactive = isOver || isCalledOff;
	const links = [...new Set(event.links ?? [])].map(safeLink).filter(Boolean);
	const detailsId = `event-${event.id}-details`;

	return (
		<article
			className={`rounded-2xl border overflow-hidden transition-colors duration-200 ${
				isInactive
					? "border-border/50 bg-input-bg/50"
					: "border-border bg-bg hover:border-primary/30 hover:shadow-sm"
			}`}
		>
			<button
				onClick={onToggle}
				aria-expanded={isExpanded}
				aria-controls={detailsId}
				className="flex w-full items-start gap-3 p-4 sm:p-5 text-left rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
			>
				<span
					className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${
						isInactive ? "bg-badge-gray-bg text-badge-gray-fg" : style.colors
					}`}
				>
					<Icon size={18} aria-hidden="true" />
				</span>

				<span className="flex-1 min-w-0">
					<span
						className={`block text-sm sm:text-base font-semibold leading-snug break-words ${
							isInactive ? "text-muted" : "text-fg"
						} ${isCalledOff ? "line-through" : ""}`}
					>
						{getTitle(event)}
					</span>
					<span className="block text-xs sm:text-sm font-medium text-primary mt-1">
						{getKeyDate(event, style.deadlineLabel, now)}
					</span>
					<span className="flex flex-wrap gap-1.5 mt-2">
						<span className="badge badge-gray">{style.label}</span>
						{isCalledOff && <span className="badge badge-red">Cancelled</span>}
						{isClosed && !isInactive && (
							<span className="badge badge-red">{style.closedLabel}</span>
						)}
					</span>
					{!isExpanded && event.description && (
						<span className="text-xs sm:text-sm text-muted leading-relaxed line-clamp-2 mt-2 break-words">
							{event.description}
						</span>
					)}
				</span>

				<motion.span
					animate={{ rotate: isExpanded ? 180 : 0 }}
					transition={{ duration: 0.25 }}
					className="text-muted p-1 shrink-0"
				>
					<ChevronDown size={18} aria-hidden="true" />
				</motion.span>
			</button>

			<AnimatePresence initial={false}>
				{isExpanded && (
					<motion.div
						id={detailsId}
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: "auto", opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.25, ease: "easeInOut" }}
						className="overflow-hidden"
					>
						<div className="border-t border-border/60 px-4 sm:px-5 py-4 space-y-4">
							{event.description && (
								<p className="text-sm text-fg leading-relaxed break-words whitespace-pre-line">
									{event.description}
								</p>
							)}

							<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
								<Detail
									icon={CalendarDays}
									label={event.category === "opportunity" ? "Starts" : "When"}
								>
									{formatWhen(event, now)}
								</Detail>
								<Detail
									icon={AlarmClock}
									label={isClosed ? style.closedLabel : style.deadlineLabel}
								>
									{formatDeadline(event, now)}
								</Detail>
								<Detail icon={MapPin} label="Venue">{event.venue}</Detail>
								<Detail icon={ListOrdered} label="Schedule">{event.schedule_note}</Detail>
								<Detail icon={Mic} label="Speaker">{event.speaker}</Detail>
								<Detail icon={Users} label="Who can take part">{event.audience}</Detail>
								<Detail icon={Gift} label="Perks">{event.perks}</Detail>
								<Detail icon={CalendarClock} label="Posted">
									{formatMoment(event.received_at, now)}
								</Detail>
							</div>

							{links.length > 0 && (
								<div className="flex flex-wrap gap-2">
									{links.map(({ href, label }) => (
										<a
											key={href}
											href={href}
											title={href}
											target="_blank"
											rel="noopener noreferrer"
											className={`${
												// Links have no labels, so any of them may be the
												// sign-up form. Stop promoting them once it is closed.
												isInactive || isClosed ? "btn-secondary" : "btn-primary"
											} gap-1.5 text-sm max-w-full`}
										>
											<span className="truncate">Open {label}</span>
											<ExternalLink size={14} className="shrink-0" aria-hidden="true" />
										</a>
									))}
								</div>
							)}

							<div className="flex items-center justify-end">
								<ShareButton event={event} />
							</div>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</article>
	);
}
