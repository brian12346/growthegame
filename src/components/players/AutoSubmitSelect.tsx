"use client";

import type { ComponentProps } from "react";

/** A <select> that submits its form as soon as you change it. */
export default function AutoSubmitSelect(props: ComponentProps<"select">) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
