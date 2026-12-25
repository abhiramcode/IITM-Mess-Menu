"use client";

import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { MinimalCarousel } from "../ui/MinimalCarousel";
import { CONNECTED_APPS_CARDS } from "./connectedApps";

interface ConnectedAppsCarouselProps {
  isOpen: boolean;
  onClose: () => void;
}

const ConnectedAppsCarousel: React.FC<ConnectedAppsCarouselProps> = ({
  isOpen,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 select-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Semi-transparent backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Carousel content */}
          <motion.div
            className="relative z-10 w-full max-w-[380px] sm:max-w-md"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <MinimalCarousel cards={CONNECTED_APPS_CARDS} onCardClick={onClose} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ConnectedAppsCarousel;
