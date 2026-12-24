import type { Metadata } from 'next';
import { ChristmasCardPage } from '@/components/templates/ChristmasCardPage';
import {
  christmasCardPath,
  christmasGreeting,
  christmasPosterPath,
  findChristmasRecipient
} from '@/lib/christmas-2026';
import { createPageMetadata } from '@/lib/seo';

type ChristmasCardRouteProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const poster = {
  url: christmasPosterPath,
  width: 1200,
  height: 630,
  alt: 'Merry Christmas & a Blessed 2027 from the Nodo Team.'
};

export async function generateMetadata({ searchParams }: ChristmasCardRouteProps): Promise<Metadata> {
  const recipient = findChristmasRecipient((await searchParams).client);
  const description = recipient
    ? `A Christmas card for ${recipient.name}, with warmest wishes from the Nodo Team.`
    : 'A Christmas card with warmest wishes from the Nodo Team.';
  const metadata = createPageMetadata({
    title: christmasGreeting.title,
    description,
    path: christmasCardPath,
    noIndex: true
  });

  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [poster] },
    twitter: { ...metadata.twitter, images: [poster.url] },
    robots: {
      index: false,
      follow: false
    }
  };
}

export default async function ChristmasCardRoute({ searchParams }: ChristmasCardRouteProps) {
  const recipient = findChristmasRecipient((await searchParams).client);

  return <ChristmasCardPage recipient={recipient} />;
}
