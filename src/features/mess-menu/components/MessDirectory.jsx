import React, { useMemo } from "react";
import { Building2, MapPin } from "lucide-react";
import { getContextForDate } from "../api/menuApi";
import { getMessPreferenceForCycle } from "../utils/weekManager";
import { describeMenu } from "../utils/messSelection";

// Same square-dot marks as the diet toggles in TodaysMenu.
const DIET_MARK_STYLES = {
	Pureveg: {
		box: "border-emerald-400 dark:border-emerald-300",
		dot: "bg-emerald-400 dark:bg-emerald-300",
	},
	Veg: {
		box: "border-green-600 dark:border-green-500",
		dot: "bg-green-600 dark:bg-green-500",
	},
	Nonveg: {
		box: "border-red-600 dark:border-red-500",
		dot: "bg-red-600 dark:bg-red-500",
	},
};

const DietMark = ({ diet }) => {
	const style = DIET_MARK_STYLES[diet];
	if (!style) return null;
	return (
		<span
			aria-hidden="true"
			className={`w-3 h-3 rounded-[2.5px] border-[1.5px] flex items-center justify-center shrink-0 ${style.box}`}
		>
			<span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
		</span>
	);
};

/** Groups a mess's menu types by cuisine: [{ cuisineLabel, diets: [...] }]. */
const groupMenusByCuisine = (menus) => {
	const groups = [];
	for (const menu of menus) {
		const info = describeMenu(menu);
		let group = groups.find((g) => g.cuisine === info.cuisine);
		if (!group) {
			group = { cuisine: info.cuisine, cuisineLabel: info.cuisineLabel, diets: [] };
			groups.push(group);
		}
		group.diets.push({ menu, diet: info.diet, label: info.dietLabel });
	}
	return groups;
};

/** Groups messes by building, keeping the JSON order of both. */
const groupMessesByBuilding = (messes) => {
	const groups = [];
	for (const mess of messes) {
		const building = mess.building || "Other";
		let group = groups.find((g) => g.building === building);
		if (!group) {
			group = { building, messes: [] };
			groups.push(group);
		}
		group.messes.push(mess);
	}
	return groups;
};

const MenuOfferings = ({ menus }) => {
	if (menus.length === 0) {
		return <span className="badge badge-gray">Food court · no fixed menu</span>;
	}
	return (
		<div className="flex flex-col gap-1.5">
			{groupMenusByCuisine(menus).map((group) => (
				<div
					key={group.cuisine}
					className="flex items-center gap-x-2 gap-y-1 flex-wrap"
				>
					{group.cuisineLabel && (
						<span className="font-medium text-fg">{group.cuisineLabel}</span>
					)}
					{group.diets.map((item) => (
						<span
							key={item.menu}
							className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-2 py-0.5 text-xs font-medium text-fg"
						>
							<DietMark diet={item.diet} />
							{item.label}
						</span>
					))}
				</div>
			))}
		</div>
	);
};

/**
 * Directory of the current cycle's messes: which menus each serves and where it is.
 * Data comes from the "messes" map in messMenu.json (same source as the mess picker).
 */
const MessDirectory = () => {
	const context = useMemo(() => getContextForDate(new Date()), []);
	const messes = useMemo(() => context?.messes || [], [context]);
	const buildingGroups = useMemo(() => groupMessesByBuilding(messes), [messes]);
	const myMessId = getMessPreferenceForCycle(context?.cycleName);

	if (messes.length === 0) return null;

	return (
		<section
			id="messes"
			className="w-full max-w-7xl mx-auto px-4 py-4 sm:py-8"
		>
			<div className="text-center mb-8">
				<h2>Messes &amp; Menus</h2>
				<p className="text-muted text-lg mt-1">
					Which mess serves what, and where to find it this cycle.
				</p>
			</div>

			<div className="max-w-4xl mx-auto rounded-xl border border-border overflow-hidden shadow-sm">
				<table className="w-full text-sm text-left border-collapse">
					<caption className="sr-only">
						Messes, the menus they serve and their locations for the{" "}
						{context?.cycleName} cycle
					</caption>
					<thead className="bg-input-bg text-xs uppercase tracking-wide text-muted">
						<tr>
							<th scope="col" className="px-4 py-3 font-semibold">
								Mess
							</th>
							<th scope="col" className="px-4 py-3 font-semibold">
								Menus
							</th>
							<th
								scope="col"
								className="hidden sm:table-cell px-4 py-3 font-semibold"
							>
								Location
							</th>
						</tr>
					</thead>
					{buildingGroups.map((group) => (
						<tbody
							key={group.building}
							className="divide-y divide-border border-t border-border"
						>
							<tr className="bg-input-bg/50">
								<th
									scope="colgroup"
									colSpan={3}
									className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-primary"
								>
									<span className="inline-flex items-center gap-1.5">
										<Building2 size={14} aria-hidden="true" />
										{group.building}
									</span>
								</th>
							</tr>
							{group.messes.map((mess) => {
								const isMine = mess.id === myMessId;
								return (
									<tr
										key={mess.id}
										className={`align-top transition-colors ${
											isMine
												? "bg-primary/5 hover:bg-primary/10"
												: "hover:bg-input-bg/60"
										}`}
									>
										<th scope="row" className="px-4 py-3 font-normal">
											<div className="flex items-center gap-2 flex-wrap">
												<span className="font-semibold text-fg">
													{mess.label}
												</span>
												{isMine && (
													<span className="badge badge-primary">Your mess</span>
												)}
											</div>
											<div className="text-xs text-muted mt-0.5">
												{mess.caterer}
											</div>
											{/* Location column is hidden on small screens; show it here instead. */}
											<div className="sm:hidden text-xs text-muted mt-1 flex items-center gap-1">
												<MapPin size={12} className="shrink-0" aria-hidden="true" />
												{mess.floor}
											</div>
										</th>
										<td className="px-4 py-3">
											<MenuOfferings menus={mess.menus} />
										</td>
										<td className="hidden sm:table-cell px-4 py-3 text-muted">
											<span className="inline-flex items-center gap-1.5">
												<MapPin size={14} className="shrink-0" aria-hidden="true" />
												{mess.location}
											</span>
										</td>
									</tr>
								);
							})}
						</tbody>
					))}
				</table>
			</div>

			<p className="text-center text-xs text-muted mt-3">
				Allocation for the {context?.cycleName} cycle. It may change from one
				cycle to the next.
			</p>
		</section>
	);
};

export default MessDirectory;
