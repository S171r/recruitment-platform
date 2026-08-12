import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: {
    default: 'RecruitAI — AI Recruitment Automation Platform',
    template: '%s | RecruitAI',
  },
  description: 'Enterprise AI-powered recruitment automation. Automatically process resumes, score candidates, and manage your entire hiring pipeline with AI.',
  keywords: ['ATS', 'recruitment', 'AI', 'hiring', 'applicant tracking system'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
