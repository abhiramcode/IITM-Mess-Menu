import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

/** A row of tabs with a sliding highlight. Scrolls sideways when it is too wide. */
export default function PillTabs({ items, active, onChange, className = "", center = false }) {
	// Tabs can come and go, which moves the active one.
	const itemsKey = items.join("|");
	const containerRef = useRef(null);
	const [indicatorStyle, setIndicatorStyle] = useState({});
	const isFirstRender = useRef(true);

	useEffect(() => {
		const el = containerRef.current?.querySelector(
			`[data-tab="${active}"]`
		);
		if (el) {
			setIndicatorStyle({
				left: el.offsetLeft,
				width: el.offsetWidth,
			});

			// On user tab selection, keep active tab visible within the horizontal scroll container
			// Avoid window.scrollIntoView to eliminate page-level jumping on load
			if (containerRef.current && !isFirstRender.current) {
				const container = containerRef.current;
				const tabLeft = el.offsetLeft;
				const tabRight = tabLeft + el.offsetWidth;
				const scrollLeft = container.scrollLeft;
				const containerWidth = container.clientWidth;

				if (tabLeft < scrollLeft) {
					container.scrollTo({ left: tabLeft - 16, behavior: "smooth" });
				} else if (tabRight > scrollLeft + containerWidth) {
					container.scrollTo({ left: tabRight - containerWidth + 16, behavior: "smooth" });
				}
			}
			isFirstRender.current = false;
		}
	}, [active, itemsKey]);

	// Mouse wheel / touchpad horizontal scroll support
	useEffect(() => {
		const el = containerRef.current;
		if (!el) return;

		const handleWheel = (e) => {
			if (el.scrollWidth > el.clientWidth) {
				if (e.deltaY !== 0 && Math.abs(e.deltaX) < Math.abs(e.deltaY)) {
					e.preventDefault();
					el.scrollLeft += e.deltaY;
				}
			}
		};

		el.addEventListener("wheel", handleWheel, { passive: false });
		return () => el.removeEventListener("wheel", handleWheel);
	}, []);

	// Mouse drag-to-scroll support for desktop
	useEffect(() => {
		const el = containerRef.current;
		if (!el) return;

		let isDown = false;
		let startX = 0;
		let scrollLeft = 0;
		let hasMoved = false;

		const handleMouseDown = (e) => {
			if (e.button !== 0) return;
			isDown = true;
			hasMoved = false;
			startX = e.pageX - el.offsetLeft;
			scrollLeft = el.scrollLeft;
		};

		const handleMouseLeave = () => {
			isDown = false;
		};

		const handleMouseUp = () => {
			isDown = false;
		};

		const handleMouseMove = (e) => {
			if (!isDown) return;
			e.preventDefault();
			const x = e.pageX - el.offsetLeft;
			const walk = (x - startX) * 1.5;
			if (Math.abs(walk) > 4) {
				hasMoved = true;
			}
			el.scrollLeft = scrollLeft - walk;
		};

		const handleClickCapture = (e) => {
			if (hasMoved) {
				e.stopPropagation();
				e.preventDefault();
			}
		};

		el.addEventListener("mousedown", handleMouseDown);
		el.addEventListener("mouseleave", handleMouseLeave);
		el.addEventListener("mouseup", handleMouseUp);
		el.addEventListener("mousemove", handleMouseMove);
		el.addEventListener("click", handleClickCapture, true);

		return () => {
			el.removeEventListener("mousedown", handleMouseDown);
			el.removeEventListener("mouseleave", handleMouseLeave);
			el.removeEventListener("mouseup", handleMouseUp);
			el.removeEventListener("mousemove", handleMouseMove);
			el.removeEventListener("click", handleClickCapture, true);
		};
	}, []);

	return (
		<div className={`relative w-full ${className}`}>
			<div
				ref={containerRef}
				className={`relative flex items-center gap-1 overflow-x-auto py-1.5 px-2 no-scrollbar cursor-grab active:cursor-grabbing select-none ${
					center ? "justify-center" : "justify-start"
				}`}
			>
				<motion.div
					className="absolute top-1.5 bottom-1.5 rounded-xl bg-primary/15 dark:bg-primary/20 pointer-events-none"
					initial={false}
					animate={indicatorStyle}
					transition={{ type: "spring", stiffness: 400, damping: 30 }}
					style={{ height: "calc(100% - 12px)" }}
				/>
				{items.map((item) => (
					<button
						key={item}
						data-tab={item}
						onClick={() => onChange(item)}
						className={`relative z-10 shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer
							${
								active === item
									? "text-primary font-semibold"
									: "text-muted hover:text-fg"
							}`}
					>
						{item}
					</button>
				))}
			</div>
		</div>
	);
}
