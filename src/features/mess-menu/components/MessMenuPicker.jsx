import React from "react";
import { MapPin } from "lucide-react";
import SelectDropdown from "./SelectDropdown";
import {
	findMess,
	getMenuLabel,
	getSelectableMesses,
	pickMenuForMess,
} from "../utils/messSelection";

/**
 * Lets the user pick a mess, then the menu it serves (e.g. Veg / Non-Veg).
 * Controlled: `value` is { mess, menu }.
 * Every mess of the cycle is listed; messes without a displayable menu (e.g. the
 * food court) are shown but disabled, since the app renders by menu.
 */
const MessMenuPicker = ({ messes = [], value, onChange, idPrefix, label = "Your Mess" }) => {
	const selectable = getSelectableMesses(messes);
	const currentMess = findMess(selectable, value?.mess);

	if (selectable.length === 0) {
		return (
			<p className="text-center text-muted border border-border rounded-lg p-4">
				No messes available for this cycle.
			</p>
		);
	}

	const handleMessChange = (e) => {
		const mess = findMess(selectable, e.target.value);
		if (!mess) return;
		onChange({ mess: mess.id, menu: pickMenuForMess(mess, value?.menu) });
	};

	const handleMenuChange = (e) => {
		onChange({ mess: value?.mess, menu: e.target.value });
	};

	return (
		<div className="space-y-3">
			<div>
				<SelectDropdown
					label={label}
					id={`${idPrefix}-mess`}
					value={currentMess?.id || ""}
					onChange={handleMessChange}
					// options={messes.map((mess) => ({
					options={selectable.map((mess) => ({
						value: mess.id,
						// label:
						// 	mess.menus.length > 0
						// 		? mess.label
						// 		: `${mess.label} (no menu available)`,
						label: mess.label,
						// disabled: mess.menus.length === 0,
					}))}
				/>
				{currentMess && (
					<p className="text-xs text-muted mt-1 flex items-center gap-1">
						<MapPin size={12} className="shrink-0" />
						{currentMess.location} · {currentMess.caterer}
					</p>
				)}
			</div>
			{currentMess && (
				<SelectDropdown
					label="Menu"
					id={`${idPrefix}-menu`}
					value={value?.menu || ""}
					onChange={handleMenuChange}
					disabled={currentMess.menus.length === 1}
					options={currentMess.menus.map((menu) => ({
						value: menu,
						label: getMenuLabel(menu),
					}))}
				/>
			)}
		</div>
	);
};

export default MessMenuPicker;
