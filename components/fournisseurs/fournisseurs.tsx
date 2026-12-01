"use client";
import { MotionConfig } from "framer-motion";
import { FournisseurToasts } from "@/components/ui/toast";

/**
 * Fournisseurs côté client :
 * - MotionConfig reducedMotion="user" : les animations Framer Motion sont coupées
 *   si le système demande « réduire les animations » (prefers-reduced-motion) ;
 * - les notifications « toast ».
 */
export function Fournisseurs({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <FournisseurToasts>{children}</FournisseurToasts>
    </MotionConfig>
  );
}
