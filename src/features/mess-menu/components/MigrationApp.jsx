import { useState } from "react";

const stepLabel = (n, text) => (
	<div
		style={{
			display: "flex",
			alignItems: "center",
			gap: "8px",
			marginBottom: "6px",
			fontWeight: 600,
			fontSize: "14px",
		}}
	>
		<span
			style={{
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				width: "22px",
				height: "22px",
				borderRadius: "50%",
				backgroundColor: "#f97316",
				color: "#fff",
				fontSize: "12px",
				flexShrink: 0,
			}}
		>
			{n}
		</span>
		{text}
	</div>
);

export const MigrationApp = () => {
	const newURL = "https://digi-mess.pages.dev";
	const [copied, setCopied] = useState(false);
	const [removed, setRemoved] = useState(false);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(newURL);
		} catch {
			const ta = document.createElement("textarea");
			ta.value = newURL;
			document.body.appendChild(ta);
			ta.select();
			document.execCommand("copy");
			document.body.removeChild(ta);
		}
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	const handleRemoveOld = async () => {
		try {
			const regs = await navigator.serviceWorker.getRegistrations();
			await Promise.all(regs.map((r) => r.unregister()));
			if (window.caches) {
				const keys = await caches.keys();
				await Promise.all(keys.map((k) => caches.delete(k)));
			}
		} catch {
			// ignore
		}
		setRemoved(true);
	};

	const handleOpenNew = () => {
		window.location.replace(`${newURL}?install=1`);
	};

	return (
		<div
			style={{
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				minHeight: "100vh",
				backgroundColor: "#111827",
				color: "#f9fafb",
				fontFamily: "sans-serif",
				textAlign: "center",
				padding: "20px",
			}}
		>
			<div
				style={{
					maxWidth: "420px",
					width: "100%",
					backgroundColor: "#1f2937",
					borderRadius: "12px",
					padding: "24px",
					boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
					textAlign: "left",
				}}
			>
				<h1
					style={{
						color: "#f97316",
						margin: "0 0 8px",
						textAlign: "center",
					}}
				>
					We've Moved!
				</h1>
				<p
					style={{
						margin: "0 0 16px",
						color: "#d1d5db",
						fontSize: "14px",
						textAlign: "center",
					}}
				>
					DigiMess has migrated to a faster Cloudflare deployment. Follow the
					steps below.
				</p>

				{/* Step 1: Copy */}
				<div style={{ marginBottom: "14px" }}>
					{stepLabel(1, "Copy the new app link")}
					<div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
						<code
							style={{
								flex: 1,
								backgroundColor: "#111827",
								padding: "8px 10px",
								borderRadius: "6px",
								fontSize: "13px",
								wordBreak: "break-all",
							}}
						>
							{newURL}
						</code>
						<button
							onClick={handleCopy}
							style={{
								padding: "8px 12px",
								borderRadius: "6px",
								border: "none",
								backgroundColor: "#f97316",
								color: "#fff",
								cursor: "pointer",
								fontWeight: 600,
							}}
						>
							{copied ? "Copied!" : "Copy"}
						</button>
					</div>
				</div>

				{/* Step 2: Remove old app */}
				<div style={{ marginBottom: "14px" }}>
					{stepLabel(2, "Remove the old app from this device by clicking below")}
					<button
						onClick={handleRemoveOld}
						disabled={removed}
						style={{
							width: "100%",
							padding: "10px",
							borderRadius: "6px",
							border: "1px solid #374151",
							backgroundColor: removed ? "#111827" : "#374151",
							color: "#f9fafb",
							cursor: removed ? "default" : "pointer",
						}}
					>
						{removed ? "Old app removed" : "Remove old app"}
					</button>
				</div>

				{/* Step 3: Open new app */}
				<div>
					{stepLabel(3, "Open the new app and Add to Homescreen")}
					<button
						onClick={handleOpenNew}
						style={{
							width: "100%",
							padding: "10px",
							borderRadius: "6px",
							border: "none",
							backgroundColor: "#f97316",
							color: "#fff",
							cursor: "pointer",
							fontWeight: 600,
						}}
					>
						Open new app
					</button>
				</div>
			</div>
		</div>
	);
};