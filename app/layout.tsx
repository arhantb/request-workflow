import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource-variable/dm-sans/wght.css";
import "./globals.css";

export const metadata = {
  title: "Request desk",
  description: "Draft, submit, and review requests.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
