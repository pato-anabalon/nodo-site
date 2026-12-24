// Christmas 2026 campaign content. This module has no imports on purpose: the email generator
// (`scripts/christmas-2026/generate-emails.mjs`) imports it directly with Node's type stripping.

export const christmasCardPath = '/christmas/2026';
export const christmasCampaignAssetsPath = '/campaigns/christmas-2026';
export const christmasGifPath = `${christmasCampaignAssetsPath}/nodo-christmas-2026.gif`;
export const christmasPosterPath = `${christmasCampaignAssetsPath}/nodo-christmas-2026-og.png`;
export const christmasCardDuration = 25;

export const christmasRecipients = [
  { slug: 'altar-ministries', name: 'Altar Ministries' },
  { slug: 'innertech', name: 'Innertech' },
  { slug: 'life-painting', name: 'Life Painting' },
  { slug: 'old-brush', name: 'Old Brush' },
  { slug: 'liberty-security', name: 'Liberty Security' },
  { slug: 'plasterpro-solution', name: 'PlasterPro Solution' },
  { slug: 'pisnco', name: 'PISnCO' },
  { slug: 'heritage-plaster', name: 'Heritage Plaster' }
] as const;

export type ChristmasRecipient = (typeof christmasRecipients)[number];

export const christmasSceneIds = ['connection', 'hope', 'faith', 'love', 'celebration'] as const;

export type ChristmasSceneId = (typeof christmasSceneIds)[number];

export type ChristmasStoryScene = {
  id: Exclude<ChristmasSceneId, 'celebration'>;
  label: string;
  start: number;
  lead: string;
  follow: string;
};

export const christmasStoryScenes: ChristmasStoryScene[] = [
  {
    id: 'connection',
    label: 'Connection',
    start: 0,
    lead: 'In a world full of connections…',
    follow: 'Christmas reminds us of the ones that matter most.'
  },
  {
    id: 'hope',
    label: 'Hope',
    start: 5,
    lead: 'A light in the darkness.',
    follow: 'A promise of hope for all the world.'
  },
  {
    id: 'faith',
    label: 'Faith',
    start: 10,
    lead: 'The greatest gift was never under a tree.',
    follow: 'As we celebrate the birth of Jesus Christ, we remember the gift of His love.'
  },
  {
    id: 'love',
    label: 'Love',
    start: 15,
    lead: 'May His peace surround your family.',
    follow: 'May your home be filled with faith, joy and love.'
  }
];

export const christmasSceneMarkers: { id: ChristmasSceneId; label: string; start: number }[] = [
  ...christmasStoryScenes.map(({ id, label, start }) => ({ id, label, start })),
  { id: 'celebration', label: 'Celebration', start: 20 }
];

export const christmasGreeting = {
  genericRecipientLine: 'To all our friends',
  title: 'Merry Christmas & a Blessed 2027',
  blessing: 'May His light guide your journey, today and into the new year.',
  signature: 'With warmest wishes, the Nodo Team.',
  motto: 'Faith. Hope. Love. Connection.',
  verse: {
    text: 'Thanks be to God for his indescribable gift!',
    reference: '2 Corinthians 9:15 (NIV)'
  }
};

export function findChristmasRecipient(value: string | string[] | undefined): ChristmasRecipient | undefined {
  const slug = Array.isArray(value) ? value[0] : value;

  if (!slug) {
    return undefined;
  }

  const normalizedSlug = slug.trim().toLowerCase();

  return christmasRecipients.find((recipient) => recipient.slug === normalizedSlug);
}

export function getChristmasRecipientLine(recipient?: ChristmasRecipient) {
  return recipient ? `To our friends at ${recipient.name}` : christmasGreeting.genericRecipientLine;
}

export function getChristmasCardHref(slug?: ChristmasRecipient['slug']) {
  return slug ? `${christmasCardPath}?client=${slug}` : christmasCardPath;
}

export function getChristmasSceneAt(time: number): ChristmasSceneId {
  const marker = [...christmasSceneMarkers].reverse().find((scene) => time >= scene.start);

  return marker?.id ?? 'connection';
}
