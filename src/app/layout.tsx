import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ResQFlow — AI Emergency Response & Coordination System',
  description:
    'Intelligent emergency operations platform managing simulated incidents, responder availability, resources, and dispatch coordination with real Graftcode Model Context Protocol (MCP) integration.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#050914] text-slate-100">
        {children}
      </body>
    </html>
  );
}
