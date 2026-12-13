import { redirect } from 'next/navigation';
import { getLocale } from '@/i18n/locale';

/** /pricing opens the pricing page in the visitor's language. */
export default async function Pricing() {
  redirect(`/${await getLocale()}/pricing`);
}
