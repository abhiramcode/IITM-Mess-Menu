const copyText = async (text) => {
	if (navigator.clipboard?.writeText) {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			// Fall through to the legacy copy path. This is also used on HTTP
			// LAN URLs, where the Clipboard API is unavailable.
		}
	}

	const textarea = document.createElement("textarea");
	textarea.value = text;
	textarea.setAttribute("readonly", "");
	textarea.style.position = "fixed";
	textarea.style.top = "-9999px";
	document.body.appendChild(textarea);
	textarea.select();

	try {
		return document.execCommand("copy");
	} catch {
		return false;
	} finally {
		document.body.removeChild(textarea);
	}
};

/**
 * Opens the native share sheet, or copies the link where there is none.
 * Resolves to "copied" when the caller should confirm the copy, else "done".
 */
export const shareLink = async ({ title, text, url }) => {
	if (typeof navigator.share === "function") {
		try {
			await navigator.share({ title, text, url });
			return "done";
		} catch (error) {
			// The user cancelled the native share sheet; do nothing.
			if (error.name === "AbortError") return "done";
			console.error("Native share failed:", error);
		}
	}

	if (await copyText(`${text}\n${url}`)) return "copied";

	// Last resort for insecure LAN URLs where both the Share and Clipboard APIs
	// are unavailable.
	window.prompt("Copy this link to share:", `${text}\n${url}`);
	return "done";
};
