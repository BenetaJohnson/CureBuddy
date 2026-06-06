import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CureBuddy | AI-Powered Healthcare Intelligence SaaS",
  description: "Modern multi-tenant healthcare intelligence platform connecting patients, clinics, doctors, students, and hospitals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
