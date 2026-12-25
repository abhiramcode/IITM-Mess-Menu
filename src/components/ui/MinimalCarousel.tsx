"use client";

import React, { useId } from "react";
import { Link } from "react-router-dom";
import { motion, LayoutGroup } from "motion/react";
import { ExternalLink } from "lucide-react";

/* --- Types --- */
export interface CarouselCard {
  id: string;
  href: string;
  title: string;
  value: string;
  color: string;
  icon: React.ElementType;
  /** Moving gradient border, like the one in FloatingMenu. */
  hasGradient?: boolean;
  isNew?: boolean;
}

interface MinimalCarouselProps {
  cards: CarouselCard[];
  /** Runs when a card is followed, for example to close a modal. */
  onCardClick?: (event: React.MouseEvent) => void;
  className?: string;
}

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 30,
  mass: 0.8,
};

const MotionLink = motion.create(Link);

export const MinimalCarousel: React.FC<MinimalCarouselProps> = ({
  cards,
  onCardClick,
  className = "",
}) => {
  // Unique per instance. With a shared id, cards would fly between the home
  // page and the Connected Apps modal when it opens.
  const groupId = useId();

  return (
    <LayoutGroup id={groupId}>
      <div
        className={`grid grid-cols-2 gap-2.5 sm:gap-3 w-full select-none font-sans ${className}`}
      >
        {cards.map((card) => (
          <MotionLink
            key={card.id}
            to={card.href}
            layoutId={card.id}
            onClick={onCardClick}
            draggable={false}
            transition={SPRING_TRANSITION}
            className="relative block min-w-0 overflow-hidden rounded-[22px] sm:rounded-[26px]
                       h-[130px] sm:h-[144px] p-[2.5px] text-white shadow-lg
                       hover:brightness-105 active:scale-[0.98] transition-all
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-primary
                       focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {card.hasGradient && (
              // A square twice as wide as the card, so that its corners stay
              // covered at every angle. Kept small because it is always moving.
              <span
                aria-hidden="true"
                data-gradient
                className="absolute left-1/2 top-1/2 w-[200%] aspect-square -translate-x-1/2 -translate-y-1/2
                           animate-[spin_3s_linear_infinite] motion-reduce:animate-none
                           bg-[conic-gradient(from_90deg_at_50%_50%,#06b6d4_0%,#d946ef_33%,#f97316_66%,#06b6d4_100%)]"
              />
            )}
            {/* Without a gradient the color also fills the border area. */}
            {!card.hasGradient && (
              <span aria-hidden="true" className={`absolute inset-0 ${card.color}`} />
            )}

            <span
              className={`relative flex h-full flex-col justify-between
                          rounded-[19.5px] sm:rounded-[23.5px] p-[11.5px] sm:p-[13.5px] ${card.color}`}
            >
              <span className="flex justify-between items-start gap-1">
                <span className="flex size-9 sm:size-10 items-center justify-center rounded-xl bg-white/15 shrink-0">
                  <card.icon size={22} className="sm:size-6" aria-hidden="true" />
                </span>
                <span className="flex items-center gap-1 sm:gap-1.5">
                  {card.isNew && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] sm:text-xs font-bold text-primary-700">
                      New
                    </span>
                  )}
                  {/* The narrowest phones have no room for both this and "New". */}
                  <span
                    className={`rounded-full bg-white/15 p-1 sm:p-1.5 text-white/90 ${
                      card.isNew ? "max-[319px]:hidden" : ""
                    }`}
                  >
                    <ExternalLink size={16} aria-hidden="true" />
                  </span>
                </span>
              </span>

              <span className="mt-2 min-w-0">
                <span className="block text-sm sm:text-base font-semibold truncate leading-tight">
                  {card.title}
                </span>
                <span className="text-[11px] sm:text-xs font-medium text-white/80 line-clamp-2 mt-1 leading-snug">
                  {card.value}
                </span>
              </span>
            </span>
          </MotionLink>
        ))}
      </div>
    </LayoutGroup>
  );
};
