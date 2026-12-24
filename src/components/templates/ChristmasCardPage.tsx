import { Cormorant_Garamond } from 'next/font/google';
import { ChristmasCard } from '@/components/organisms/ChristmasCard';
import {
  christmasGreeting,
  christmasStoryScenes,
  getChristmasRecipientLine,
  type ChristmasRecipient
} from '@/lib/christmas-2026';
import { cn } from '@/lib/utils';

const christmasSerif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-christmas-serif',
  display: 'swap'
});

type ChristmasCardPageProps = {
  recipient?: ChristmasRecipient;
};

export function ChristmasCardPage({ recipient }: ChristmasCardPageProps) {
  const recipientLine = getChristmasRecipientLine(recipient);

  return (
    <main
      data-testid="christmas-card-main"
      className={cn(christmasSerif.variable, 'fixed inset-0 overflow-hidden bg-[#040307] text-white')}
    >
      {/* The animated stage is decorative; this transcript carries the full message for assistive tech. */}
      <article data-testid="christmas-card-transcript" className="sr-only">
        <h1>{christmasGreeting.title}</h1>
        <p>{recipientLine}</p>
        {christmasStoryScenes.map((scene) => (
          <section key={scene.id} aria-label={scene.label}>
            <p>{scene.lead}</p>
            <p>{scene.follow}</p>
          </section>
        ))}
        <p>{christmasGreeting.blessing}</p>
        <p>{christmasGreeting.signature}</p>
        <p>{christmasGreeting.motto}</p>
        <blockquote>
          <p>{christmasGreeting.verse.text}</p>
          <footer>{christmasGreeting.verse.reference}</footer>
        </blockquote>
      </article>

      <ChristmasCard recipientLine={recipientLine} />
    </main>
  );
}
