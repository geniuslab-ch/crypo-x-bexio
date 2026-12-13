import type { Locale } from './dictionaries';

/**
 * Pricing page copy (public /{lang}/pricing and the in-app billing page). Amounts are never written here: they come
 * from src/core/pricing.ts. Every claim must match what the app really does.
 */
export interface PricingCopy {
  nav: string;
  metaTitle: string;
  metaDescription: string;
  kicker: string;
  title: string;
  lead: string;
  colFiles: string;
  colUnit: string;
  colTotal: string;
  rowOne: string;
  rowRange: string;
  rowFrom: string;
  included: string;
  capTitle: string;
  capText: string;
  calcLabel: string;
  calcFiles: string;
  calcPrice: string;
  perMonth: string;
  perFile: string;
  trial: string;
  cta: string;
  ctaLogged: string;
  fileDef: string;
  vat: string;
  bexioNote: string;
  featuresTitle: string;
  features: string[];
  faqTitle: string;
  faq: { q: string; a: string }[];
}

const fr: PricingCopy = {
  nav: 'Tarifs',
  metaTitle: 'Tarifs — Crypto2Books',
  metaDescription: 'Un prix par dossier client qui baisse avec le volume, puis un plafond fixe. 14 jours d’essai gratuit, sans carte de crédit.',
  kicker: 'Tarifs simples',
  title: 'Vous payez par dossier. Puis plus rien de plus.',
  lead: 'Le prix suit le nombre de dossiers clients que vous gérez et baisse à chaque palier. Une fois le plafond atteint, il reste fixe, quel que soit le nombre de dossiers.',
  colFiles: 'Dossiers clients',
  colUnit: 'Prix par dossier / mois',
  colTotal: 'Total mensuel au bout du palier',
  rowOne: '1er dossier',
  rowRange: 'Du {from}e au {to}e',
  rowFrom: 'Dès le {from}e',
  included: 'inclus',
  capTitle: 'Plafond : CHF {cap} par mois',
  capText: 'Dès {n} dossiers, le prix ne bouge plus : 20, 50 ou 200 dossiers coûtent CHF {cap} par mois.',
  calcLabel: 'Calculez votre prix',
  calcFiles: 'Nombre de dossiers clients',
  calcPrice: 'Votre prix',
  perMonth: '/ mois',
  perFile: 'soit CHF {v} par dossier',
  trial: '14 jours d’essai gratuit, sans carte de crédit.',
  cta: 'Démarrer l’essai gratuit',
  ctaLogged: 'Voir mon abonnement',
  fileDef: 'Un dossier = une entreprise, une fondation ou une personne dont vous tenez la comptabilité crypto. Wallets, exchanges et transactions sans limite dans chaque dossier.',
  vat: 'Prix en CHF, hors TVA. Paiement mensuel sécurisé par Stripe, résiliable à la fin de chaque mois.',
  bexioNote: 'L’abonnement bexio n’est pas compris : Crypto2Books envoie les écritures dans votre bexio existant.',
  featuresTitle: 'Compris dans chaque dossier',
  features: [
    'Imports Kraken, Coinbase, Binance, wallets Bitcoin, Ethereum, Solana, Cardano, ICP et modèle CSV universel',
    'Conversion CHF documentée, FIFO ou coût moyen pondéré',
    'Écritures validées envoyées dans bexio, sans doublon',
    'Rapprochement des soldes, clôture d’exercice et valeurs fiscales AFC',
    'Dossier d’audit PDF et piste d’audit complète pour la fiduciaire',
    'Interface en français, allemand, italien et anglais',
  ],
  faqTitle: 'Questions sur les tarifs',
  faq: [
    { q: 'Que se passe-t-il après les 14 jours ?', a: 'Vous choisissez de vous abonner depuis la page Abonnement de l’application. Si vous vous abonnez pendant l’essai, le premier paiement n’a lieu qu’à la fin de l’essai.' },
    { q: 'Et si j’ajoute un dossier en cours de mois ?', a: 'L’abonnement Stripe est mis à jour automatiquement et la différence est calculée au prorata sur la facture suivante.' },
    { q: 'Qui paie quand une fiduciaire gère le dossier d’un client ?', a: 'La personne qui a créé le dossier : le propriétaire pour sa propre société, ou la fiduciaire pour les dossiers qu’elle a ouverts. Chaque dossier n’est compté qu’une fois par personne.' },
    { q: 'Puis-je résilier ?', a: 'Oui, à tout moment depuis « Gérer l’abonnement » : l’accès reste ouvert jusqu’à la fin du mois payé.' },
  ],
};

const de: PricingCopy = {
  nav: 'Preise',
  metaTitle: 'Preise — Crypto2Books',
  metaDescription: 'Ein Preis pro Mandantendossier, der mit der Menge sinkt, dann ein fester Höchstpreis. 14 Tage gratis testen, ohne Kreditkarte.',
  kicker: 'Einfache Preise',
  title: 'Sie zahlen pro Dossier. Ab einer Grenze nichts mehr dazu.',
  lead: 'Der Preis richtet sich nach der Zahl Ihrer Mandantendossiers und sinkt mit jeder Stufe. Ist der Höchstpreis erreicht, bleibt er fix, egal wie viele Dossiers dazukommen.',
  colFiles: 'Mandantendossiers',
  colUnit: 'Preis pro Dossier / Monat',
  colTotal: 'Monatstotal am Ende der Stufe',
  rowOne: '1. Dossier',
  rowRange: '{from}. bis {to}. Dossier',
  rowFrom: 'Ab dem {from}. Dossier',
  included: 'inbegriffen',
  capTitle: 'Höchstpreis: CHF {cap} pro Monat',
  capText: 'Ab {n} Dossiers bleibt der Preis gleich: 20, 50 oder 200 Dossiers kosten CHF {cap} pro Monat.',
  calcLabel: 'Ihren Preis berechnen',
  calcFiles: 'Anzahl Mandantendossiers',
  calcPrice: 'Ihr Preis',
  perMonth: '/ Monat',
  perFile: 'also CHF {v} pro Dossier',
  trial: '14 Tage gratis testen, ohne Kreditkarte.',
  cta: 'Gratis testen',
  ctaLogged: 'Mein Abonnement',
  fileDef: 'Ein Dossier = ein Unternehmen, eine Stiftung oder eine Person, deren Krypto-Buchhaltung Sie führen. Wallets, Börsen und Transaktionen ohne Limite pro Dossier.',
  vat: 'Preise in CHF, exkl. MWST. Monatliche Zahlung sicher über Stripe, auf jedes Monatsende kündbar.',
  bexioNote: 'Das bexio-Abonnement ist nicht inbegriffen: Crypto2Books sendet die Buchungen in Ihr bestehendes bexio.',
  featuresTitle: 'In jedem Dossier inbegriffen',
  features: [
    'Importe von Kraken, Coinbase, Binance, Bitcoin-, Ethereum-, Solana-, Cardano- und ICP-Wallets sowie universelle CSV-Vorlage',
    'Belegte Umrechnung in CHF, FIFO oder gewichteter Durchschnitt',
    'Freigegebene Buchungen ohne Doppel an bexio gesendet',
    'Saldenabstimmung, Jahresabschluss und ESTV-Steuerwerte',
    'Audit-Dossier als PDF und lückenloser Prüfpfad für den Treuhänder',
    'Oberfläche auf Deutsch, Französisch, Italienisch und Englisch',
  ],
  faqTitle: 'Fragen zu den Preisen',
  faq: [
    { q: 'Was passiert nach den 14 Tagen?', a: 'Sie abonnieren auf der Seite «Abonnement» in der App. Abonnieren Sie während der Testphase, erfolgt die erste Zahlung erst an deren Ende.' },
    { q: 'Und wenn ich mitten im Monat ein Dossier hinzufüge?', a: 'Das Stripe-Abonnement wird automatisch angepasst, die Differenz wird anteilig auf der nächsten Rechnung verrechnet.' },
    { q: 'Wer zahlt, wenn ein Treuhänder das Dossier eines Kunden führt?', a: 'Wer das Dossier eröffnet hat: der Inhaber für die eigene Firma oder der Treuhänder für die von ihm eröffneten Dossiers. Jedes Dossier wird pro Person nur einmal gezählt.' },
    { q: 'Kann ich kündigen?', a: 'Ja, jederzeit über «Abonnement verwalten»: Der Zugang bleibt bis zum Ende des bezahlten Monats offen.' },
  ],
};

const it: PricingCopy = {
  nav: 'Prezzi',
  metaTitle: 'Prezzi — Crypto2Books',
  metaDescription: 'Un prezzo per incarto cliente che scende con il volume, poi un tetto fisso. 14 giorni di prova gratuita, senza carta di credito.',
  kicker: 'Prezzi semplici',
  title: 'Pagate per incarto. Poi niente di più.',
  lead: 'Il prezzo segue il numero di incarti clienti che gestite e scende a ogni soglia. Raggiunto il tetto, resta fisso, qualunque sia il numero di incarti.',
  colFiles: 'Incarti clienti',
  colUnit: 'Prezzo per incarto / mese',
  colTotal: 'Totale mensile a fine soglia',
  rowOne: '1° incarto',
  rowRange: 'Dal {from}° al {to}°',
  rowFrom: 'Dal {from}° in poi',
  included: 'incluso',
  capTitle: 'Tetto: CHF {cap} al mese',
  capText: 'Da {n} incarti il prezzo non cambia più: 20, 50 o 200 incarti costano CHF {cap} al mese.',
  calcLabel: 'Calcolate il vostro prezzo',
  calcFiles: 'Numero di incarti clienti',
  calcPrice: 'Il vostro prezzo',
  perMonth: '/ mese',
  perFile: 'cioè CHF {v} per incarto',
  trial: '14 giorni di prova gratuita, senza carta di credito.',
  cta: 'Inizia la prova gratuita',
  ctaLogged: 'Il mio abbonamento',
  fileDef: 'Un incarto = un’azienda, una fondazione o una persona di cui tenete la contabilità crypto. Wallet, exchange e transazioni senza limiti in ogni incarto.',
  vat: 'Prezzi in CHF, IVA esclusa. Pagamento mensile sicuro tramite Stripe, disdicibile alla fine di ogni mese.',
  bexioNote: 'L’abbonamento bexio non è incluso: Crypto2Books invia le registrazioni nel vostro bexio esistente.',
  featuresTitle: 'Incluso in ogni incarto',
  features: [
    'Import da Kraken, Coinbase, Binance, wallet Bitcoin, Ethereum, Solana, Cardano, ICP e modello CSV universale',
    'Conversione in CHF documentata, FIFO o costo medio ponderato',
    'Registrazioni convalidate inviate a bexio, senza doppioni',
    'Riconciliazione dei saldi, chiusura d’esercizio e valori fiscali AFC',
    'Dossier di audit in PDF e traccia di audit completa per la fiduciaria',
    'Interfaccia in italiano, francese, tedesco e inglese',
  ],
  faqTitle: 'Domande sui prezzi',
  faq: [
    { q: 'Cosa succede dopo i 14 giorni?', a: 'Vi abbonate dalla pagina Abbonamento dell’applicazione. Se vi abbonate durante la prova, il primo pagamento avviene solo alla fine della prova.' },
    { q: 'E se aggiungo un incarto a metà mese?', a: 'L’abbonamento Stripe viene aggiornato automaticamente e la differenza è calcolata pro rata sulla fattura successiva.' },
    { q: 'Chi paga quando una fiduciaria gestisce l’incarto di un cliente?', a: 'Chi ha creato l’incarto: il titolare per la propria società, o la fiduciaria per gli incarti che ha aperto. Ogni incarto è contato una sola volta per persona.' },
    { q: 'Posso disdire?', a: 'Sì, in qualsiasi momento da «Gestisci abbonamento»: l’accesso resta aperto fino alla fine del mese pagato.' },
  ],
};

const en: PricingCopy = {
  nav: 'Pricing',
  metaTitle: 'Pricing — Crypto2Books',
  metaDescription: 'A price per client file that drops with volume, then a fixed cap. 14-day free trial, no credit card.',
  kicker: 'Simple pricing',
  title: 'You pay per file. Then nothing more.',
  lead: 'The price follows the number of client files you manage and drops at each tier. Once the cap is reached it stays fixed, however many files you add.',
  colFiles: 'Client files',
  colUnit: 'Price per file / month',
  colTotal: 'Monthly total at the end of the tier',
  rowOne: '1st file',
  rowRange: 'Files {from} to {to}',
  rowFrom: 'From file {from}',
  included: 'included',
  capTitle: 'Cap: CHF {cap} per month',
  capText: 'From {n} files the price no longer changes: 20, 50 or 200 files cost CHF {cap} per month.',
  calcLabel: 'Work out your price',
  calcFiles: 'Number of client files',
  calcPrice: 'Your price',
  perMonth: '/ month',
  perFile: 'that is CHF {v} per file',
  trial: '14-day free trial, no credit card.',
  cta: 'Start the free trial',
  ctaLogged: 'My subscription',
  fileDef: 'A file = a company, foundation or person whose crypto accounting you keep. Unlimited wallets, exchanges and transactions in each file.',
  vat: 'Prices in CHF, excluding VAT. Monthly payment secured by Stripe, cancellable at the end of any month.',
  bexioNote: 'The bexio subscription is not included: Crypto2Books posts entries into your existing bexio.',
  featuresTitle: 'Included in every file',
  features: [
    'Imports from Kraken, Coinbase, Binance, Bitcoin, Ethereum, Solana, Cardano and ICP wallets, plus a universal CSV template',
    'Documented CHF conversion, FIFO or weighted average cost',
    'Validated entries sent to bexio, without duplicates',
    'Balance reconciliation, year-end closing and Federal Tax Administration tax values',
    'PDF audit file and full audit trail for the fiduciary',
    'Interface in English, French, German and Italian',
  ],
  faqTitle: 'Pricing questions',
  faq: [
    { q: 'What happens after 14 days?', a: 'You subscribe from the Subscription page in the app. If you subscribe during the trial, the first payment only happens when the trial ends.' },
    { q: 'What if I add a file mid-month?', a: 'The Stripe subscription is updated automatically and the difference is prorated on the next invoice.' },
    { q: 'Who pays when a fiduciary manages a client’s file?', a: 'Whoever created the file: the owner for their own company, or the fiduciary for the files they opened. Each file is counted once per person.' },
    { q: 'Can I cancel?', a: 'Yes, at any time from “Manage subscription”: access stays open until the end of the paid month.' },
  ],
};

export const PRICING: Record<Locale, PricingCopy> = { fr, de, it, en };
