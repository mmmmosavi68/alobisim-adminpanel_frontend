import type { ReactNode } from "react";
import { Direction } from "radix-ui";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/features/auth/auth-context";
import { I18nProvider, useI18n } from "@/lib/i18n/i18n-context";
import { ThemeProvider, useTheme } from "@/lib/theme/theme-context";

function InnerProviders({ children }: { children: ReactNode }) {
  const { dir } = useI18n();
  const { theme } = useTheme();

  return (
    <Direction.Provider dir={dir}>
      <TooltipProvider>
        <AuthProvider>
          {children}
          <Toaster
            position={dir === "rtl" ? "bottom-left" : "bottom-right"}
            theme={theme}
            richColors
            closeButton
          />
        </AuthProvider>
      </TooltipProvider>
    </Direction.Provider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <InnerProviders>{children}</InnerProviders>
      </ThemeProvider>
    </I18nProvider>
  );
}
