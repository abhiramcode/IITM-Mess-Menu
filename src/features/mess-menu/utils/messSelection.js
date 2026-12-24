import { CUISINE_DIET_MAPPING, MENUS } from "../api/constants";

/**
 * Helpers for the mess -> menu-type abstraction.
 * A "selection" is { mess: messId | null, menu: menuType | "" }.
 * Messes come from the context (`context.messes`), already filtered to menus that exist.
 */

export const getMenuLabel = (menu) =>
	MENUS.find((m) => m.value === menu)?.label || menu || "";

/** Diet key (Veg / Nonveg / Pureveg) for a menu type, used to keep the diet when switching mess. */
const getDietForMenu = (menu) => {
	for (const dietMap of Object.values(CUISINE_DIET_MAPPING)) {
		for (const [diet, value] of Object.entries(dietMap)) {
			if (value === menu) return diet;
		}
	}
	return null;
};

const CUISINE_LABELS = {
	South: "South Indian",
	North: "North Indian",
	Unified: "Unified",
	Protein: "Protein",
};

/**
 * Splits a menu type into display parts, e.g. South_Non_Veg ->
 * { cuisine: "South", cuisineLabel: "South Indian", diet: "Nonveg", dietLabel: "Non-Veg" }.
 * Unknown menu types fall back to their full label as a single "diet".
 */
export const describeMenu = (menu) => {
	for (const [cuisine, dietMap] of Object.entries(CUISINE_DIET_MAPPING)) {
		for (const [diet, value] of Object.entries(dietMap)) {
			if (value !== menu) continue;
			const dietLabel =
				diet === "Nonveg"
					? "Non-Veg"
					: diet === "Pureveg"
					? cuisine === "North"
						? "No Onion/Garlic"
						: "Pure Veg"
					: "Veg";
			return {
				cuisine,
				cuisineLabel: CUISINE_LABELS[cuisine] || cuisine,
				diet,
				dietLabel,
			};
		}
	}
	return { cuisine: menu, cuisineLabel: "", diet: null, dietLabel: getMenuLabel(menu) };
};

/** Messes that serve at least one available menu (e.g. excludes the food court). */
export const getSelectableMesses = (messes) =>
	(messes || []).filter((mess) => mess.menus.length > 0);

export const findMess = (messes, messId) =>
	(messId && (messes || []).find((mess) => mess.id === messId)) || null;

/** Every mess serving a menu TYPE; several messes can share one (e.g. North_Veg). */
export const getMessesServingMenu = (messes, menu) =>
	menu ? (messes || []).filter((mess) => mess.menus.includes(menu)) : [];

/** Picks the menu of `mess` closest to `previousMenu`: same menu, else same diet, else first. */
export const pickMenuForMess = (mess, previousMenu) => {
	if (!mess || mess.menus.length === 0) return "";
	if (mess.menus.includes(previousMenu)) return previousMenu;
	const diet = getDietForMenu(previousMenu);
	return (
		mess.menus.find((menu) => diet && getDietForMenu(menu) === diet) ||
		mess.menus[0]
	);
};

/**
 * Turns a possibly partial / stale stored preference into a valid selection.
 * Legacy users only have a menu type: infer the first mess serving it.
 */
export const resolveMessSelection = (messes = [], { mess, menu } = {}) => {
	const selectable = getSelectableMesses(messes);
	const storedMess = findMess(selectable, mess);
	if (storedMess) {
		return { mess: storedMess.id, menu: pickMenuForMess(storedMess, menu) };
	}
	const servingMess = menu ? getMessesServingMenu(selectable, menu)[0] : null;
	if (servingMess) return { mess: servingMess.id, menu };
	const first = selectable[0];
	return first
		? { mess: first.id, menu: pickMenuForMess(first, menu) }
		: { mess: null, menu: "" };
};

/**
 * The mess to show for a saved preference. Uses the stored mess if it still serves
 * the menu; otherwise infers it only when exactly one mess serves that menu.
 */
export const getDisplayMess = (messes = [], messId, menu) => {
	const stored = findMess(messes, messId);
	if (stored && (!menu || stored.menus.includes(menu))) return stored;
	const serving = menu ? getMessesServingMenu(messes, menu) : [];
	return serving.length === 1 ? serving[0] : null;
};
