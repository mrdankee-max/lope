"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Button as GlassButtonBase } from "@/vendor/glisse";

/**
 * Thin wrapper around Glisse's real Liquid Glass <Button>, sized to fit
 * where the app used to render a plain `.icon-btn`.
 */
export default function GlassIconButton({
  icon,
  accent,
  size = 36,
  style,
  ...props
}: {
  icon: ReactNode;
  accent?: boolean;
  size?: number;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return (
    <GlassButtonBase
      icon={icon}
      variant={accent ? "filled" : "glass"}
      style={{ width: size, height: size, borderRadius: size / 2, ...style }}
      {...props}
    />
  );
}
