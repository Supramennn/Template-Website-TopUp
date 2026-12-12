"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

import { Button } from "@/components/ui/Button";

export function ConfirmSubmit({
  children,
  confirmation,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  confirmation: string;
}) {
  return (
    <Button
      {...props}
      type="submit"
      variant="danger"
      size="sm"
      onClick={(event) => {
        if (!window.confirm(confirmation)) event.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
