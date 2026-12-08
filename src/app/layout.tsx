import type { Metadata } from "next";

import "./globals.css";

const themeScript = `
(() => {
  try {
    const savedTheme = window.localStorage.getItem("helpdesk-theme");
    const theme = savedTheme === "dark" || savedTheme === "system" ? savedTheme : "light";
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && prefersDark));
  } catch {}
})();
`;

export const metadata: Metadata = {
  title: "IT Helpdesk",
  description: "IT Helpdesk and ticket management application",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
