"use client"

import { useTheme } from "@/components/providers/ThemeProvider"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-5" aria-hidden="true" />
        ),
        info: (
          <InfoIcon className="size-5" aria-hidden="true" />
        ),
        warning: (
          <TriangleAlertIcon className="size-5" aria-hidden="true" />
        ),
        error: (
          <OctagonXIcon className="size-5" aria-hidden="true" />
        ),
        loading: (
          <Loader2Icon className="size-5 animate-spin" aria-hidden="true" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast text-[0.9375rem]",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
