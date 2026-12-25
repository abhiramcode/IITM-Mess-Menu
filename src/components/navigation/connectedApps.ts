import { CalendarDays, Store, UtensilsCrossed } from "lucide-react";
import type { CarouselCard } from "../ui/MinimalCarousel";

/* --- Feature flags --- */
/** Moving gradient border on the cards marked `hasGradient`. */
const ENABLE_CARD_GRADIENT = true;
/** "New" label on the cards marked `isNew`. */
const ENABLE_NEW_BADGE = true;
/** Cards on the home page, below today's menu. */
export const SHOW_APPS_ON_HOME_PAGE = true;

const CARDS: CarouselCard[] = [
  {
    id: "digimess",
    href: "/",
    title: "DigiMess",
    value: "Stay updated with Menu",
    color: "bg-primary-500",
    icon: UtensilsCrossed,
  },
  {
    id: "digievents",
    href: "/events",
    title: "DigiEvents",
    value: "Stay updated with Events",
    color: "bg-primary-700",
    icon: CalendarDays,
    hasGradient: true,
    isNew: true,
  },
  {
    id: "digifacilities",
    href: "/facilities",
    title: "DigiFacilities",
    value: "Stay updated with Facilities",
    color: "bg-primary-900",
    icon: Store,
    hasGradient: true,
  },
];

export const CONNECTED_APPS_CARDS: CarouselCard[] = CARDS.map((card) => ({
  ...card,
  hasGradient: ENABLE_CARD_GRADIENT && card.hasGradient,
  isNew: ENABLE_NEW_BADGE && card.isNew,
}));
