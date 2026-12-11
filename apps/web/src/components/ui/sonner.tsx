import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-center"
      offset={76}
      mobileOffset={{ bottom: 80 }}
      toastOptions={{
        style: {
          background: "var(--surface)",
          color: "var(--text)",
          border: "1px solid var(--border-strong)",
          borderRadius: "1rem",
          fontFamily: "var(--font-sans)",
          fontSize: "0.75rem",
          fontWeight: 600,
        },
      }}
    />
  );
}
