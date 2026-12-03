"use client";

import { motion } from "motion/react";
import { fadeUp, staggerContainer, viewport } from "@/lib/animations";

const restaurants = [
  "SPICE GARDEN",
  "URBAN PLATE",
  "THE GREEN TABLE",
  "CAFÉ AROMA",
  "MUMBAI GRILL",
  "BIRYANI HOUSE",
];

export default function TrustSection() {
  return (
    <section className="relative border-y border-[#073b2d]/10 bg-[#faf9f4]">
      <div className="mx-auto max-w-[1180px] px-6 py-12 lg:px-10 lg:py-14">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
        >
          {/* Trust label */}
          <motion.div
            variants={fadeUp}
            className="flex flex-col items-center text-center"
          >
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#073b2d]/15" />

              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#537063]">
                Trusted by 5,000+ restaurants
              </p>

              <span className="h-px w-8 bg-[#073b2d]/15" />
            </div>

            <p className="mt-3 max-w-[480px] text-xs leading-5 text-[#8a958f]">
              From independent cafés to growing restaurant groups,
              BOMBAY DESK helps teams run their daily operations with
              confidence.
            </p>
          </motion.div>

          {/* Restaurant names */}
          <motion.div
            variants={staggerContainer}
            className="mt-9 grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3 lg:grid-cols-6"
          >
            {restaurants.map((restaurant, index) => (
              <motion.div
                key={restaurant}
                variants={{
                  hidden: {
                    opacity: 0,
                    y: 12,
                    scale: 0.98,
                  },
                  visible: {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: {
                      duration: 0.5,
                      delay: index * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    },
                  },
                }}
                whileHover={{
                  y: -2,
                  opacity: 1,
                  scale: 1.03,
                }}
                className="group flex cursor-default items-center justify-center"
              >
                <span className="relative text-center font-serif text-[13px] font-semibold tracking-[0.08em] text-[#52665c]/65 transition-colors duration-300 group-hover:text-[#073b2d]">
                  {restaurant}

                  {/* Animated underline */}
                  <span className="absolute -bottom-2 left-1/2 h-px w-0 -translate-x-1/2 bg-[#7ca34c] transition-all duration-300 group-hover:w-3/4" />
                </span>
              </motion.div>
            ))}
          </motion.div>

          {/* Bottom metrics */}
          <motion.div
            variants={fadeUp}
            className="mx-auto mt-10 grid max-w-[650px] grid-cols-3 border-t border-[#073b2d]/10 pt-7"
          >
            <TrustMetric
              value="5K+"
              label="Restaurants"
            />

            <TrustMetric
              value="99.9%"
              label="Platform uptime"
              border
            />

            <TrustMetric
              value="24/7"
              label="Operations"
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function TrustMetric({
  value,
  label,
  border = false,
}: {
  value: string;
  label: string;
  border?: boolean;
}) {
  return (
    <div
      className={`text-center ${
        border ? "border-x border-[#073b2d]/10" : ""
      }`}
    >
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        whileInView={{
          opacity: 1,
          y: 0,
        }}
        viewport={{
          once: true,
        }}
        transition={{
          duration: 0.5,
        }}
        className="font-serif text-2xl font-semibold tracking-[-0.04em] text-[#073b2d] sm:text-3xl"
      >
        {value}
      </motion.p>

      <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.14em] text-[#8a958f]">
        {label}
      </p>
    </div>
  );
}