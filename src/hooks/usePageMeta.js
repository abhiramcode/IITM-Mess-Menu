import { useEffect } from "react";

/**
 * Sets the tab title and canonical URL while a page is open. index.html holds
 * the home page's values, which are restored when the page closes.
 */
export const usePageMeta = (title, path) => {
	useEffect(() => {
		const canonical = document.querySelector('link[rel="canonical"]');
		const previousTitle = document.title;
		const previousHref = canonical?.href;

		document.title = title;
		if (canonical) canonical.href = new URL(path, previousHref).href;

		return () => {
			document.title = previousTitle;
			if (canonical) canonical.href = previousHref;
		};
	}, [title, path]);
};
