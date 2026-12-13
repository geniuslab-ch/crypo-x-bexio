import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PricingPage } from '@/components/pricing/PricingPage';
import { LOCALES } from '@/i18n/dictionaries';
import { isLocale } from '@/i18n/locale';
import { PRICING } from '@/i18n/pricing';
import { currentSession } from '@/server/auth/next';

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const c = PRICING[lang];
  return {
    title: c.metaTitle,
    description: c.metaDescription,
    alternates: { canonical: `/${lang}/pricing`, languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}/pricing`])) },
  };
}

export default async function LocalizedPricing({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const session = await currentSession().catch(() => null);
  return <PricingPage locale={lang} loggedIn={!!session} />;
}
