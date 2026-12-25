import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Check, Settings, Share2 } from "lucide-react";
import ThemeToggle from "../ui/ThemeToggle";
import { shareLink } from "../../lib/share";
import { APP_NAME } from "../../features/mess-menu/api/constants";

const getShareData = (pathname) => {
	const { origin } = window.location;
	if (pathname.startsWith("/events")) {
		return {
			title: "DigiEvents",
			text: "See what's happening at IIT Madras",
			url: origin + pathname,
		};
	}
	if (pathname === "/facilities") {
		return {
			title: "DigiFacilities",
			text: "Check what's open at IIT Madras",
			url: origin + pathname,
		};
	}
	return { title: APP_NAME, text: "Look what's in the menu today", url: origin };
};

const Navbar = ({ onOpenSettings }) => {
	const { pathname } = useLocation();
	const [isCopied, setIsCopied] = useState(false);
	const copyResetTimer = useRef(null);

	useEffect(() => {
		return () => {
			if (copyResetTimer.current) {
				clearTimeout(copyResetTimer.current);
			}
		};
	}, []);

	const handleShare = async () => {
		const result = await shareLink(getShareData(pathname));
		if (result !== "copied") return;

		setIsCopied(true);
		if (copyResetTimer.current) clearTimeout(copyResetTimer.current);
		copyResetTimer.current = setTimeout(() => setIsCopied(false), 2000);
	};

	return (
		<header className="sticky top-0 z-50 w-full border-b border-border bg-bg/80 backdrop-blur-md">
			<div className="container mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
				{/* Left side: Logo */}
				<div className="flex items-center gap-2">
					<img src="/logo.svg" alt="IITM Mess Logo" className="h-8 w-8" />
					<span className="text-xl font-bold text-fg">{APP_NAME}</span>
				</div>

				{/* Right side: Icons */}
				<div className="flex items-center gap-2">
					<button
						onClick={handleShare}
						className="p-2 rounded-full text-muted transition-colors hover:text-fg hover:bg-input-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						aria-label={isCopied ? "Link copied" : "Share this page"}
						title={isCopied ? "Link copied" : "Share"}
					>
						{isCopied ? <Check size={20} /> : <Share2 size={20} />}
					</button>
					<ThemeToggle />
					<button
						onClick={onOpenSettings}
						className="p-2 rounded-full text-muted transition-colors hover:text-fg hover:bg-input-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						aria-label="Open settings"
					>
						<Settings size={20} />
					</button>
				</div>
			</div>
		</header>
	);
};

export default Navbar;
