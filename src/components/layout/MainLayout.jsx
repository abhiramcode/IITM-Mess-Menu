import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ErrorBoundary, { PageError } from "../ui/ErrorBoundary";

/**
 * The global layout wrapper. Renders Navbar, page content (via Outlet), and Footer.
 * This is used as the layout route element in the router.
 */
const MainLayout = ({ onOpenSettings }) => {
	const { pathname } = useLocation();

	return (
		<div className="min-h-screen bg-bg font-sans text-fg transition-colors">
			<Navbar onOpenSettings={onOpenSettings} />
			<main>
				<ErrorBoundary fallback={<PageError />} resetKey={pathname}>
					<Outlet />
				</ErrorBoundary>
			</main>
			<Footer />
		</div>
	);
};

export default MainLayout;
