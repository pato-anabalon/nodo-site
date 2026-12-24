import {
  christmasCardPath,
  christmasRecipients,
  christmasSceneMarkers,
  findChristmasRecipient,
  getChristmasCardHref,
  getChristmasRecipientLine,
  getChristmasSceneAt
} from './christmas-2026';

describe('christmas-2026', () => {
  describe('christmasRecipients', () => {
    it('should register the client cards with unique slugs', () => {
      const slugs = christmasRecipients.map((recipient) => recipient.slug);

      expect(slugs).toEqual([
        'altar-ministries',
        'innertech',
        'life-painting',
        'old-brush',
        'liberty-security',
        'plasterpro-solution',
        'pisnco',
        'heritage-plaster'
      ]);
      expect(new Set(slugs).size).toBe(slugs.length);
    });
  });

  describe('findChristmasRecipient', () => {
    it.each(christmasRecipients.map((recipient) => [recipient.slug, recipient.name]))(
      'should find %s',
      (slug, name) => {
        expect(findChristmasRecipient(slug)).toEqual(expect.objectContaining({ name }));
      }
    );

    it('should normalise case and surrounding whitespace', () => {
      expect(findChristmasRecipient('  PlasterPro-Solution ')?.name).toBe('PlasterPro Solution');
    });

    it('should use the first value when the parameter is repeated', () => {
      expect(findChristmasRecipient(['old-brush', 'innertech'])?.name).toBe('Old Brush');
    });

    it.each([undefined, '', 'unknown-client', '<script>alert(1)</script>', 'Altar Ministries'])(
      'should not match %p',
      (value) => {
        expect(findChristmasRecipient(value)).toBeUndefined();
      }
    );
  });

  describe('getChristmasRecipientLine', () => {
    it('should greet a registered client by name', () => {
      expect(getChristmasRecipientLine(findChristmasRecipient('liberty-security'))).toBe(
        'To our friends at Liberty Security'
      );
    });

    it('should fall back to the generic greeting', () => {
      expect(getChristmasRecipientLine()).toBe('To all our friends');
    });
  });

  describe('getChristmasCardHref', () => {
    it('should build the personalised card link', () => {
      expect(getChristmasCardHref('innertech')).toBe(`${christmasCardPath}?client=innertech`);
    });

    it('should build the generic card link', () => {
      expect(getChristmasCardHref()).toBe(christmasCardPath);
    });
  });

  describe('getChristmasSceneAt', () => {
    it.each(christmasSceneMarkers.map((scene) => [scene.start + 0.5, scene.id]))(
      'should map %ss to the %s scene',
      (time, sceneId) => {
        expect(getChristmasSceneAt(time)).toBe(sceneId);
      }
    );

    it('should clamp times before the start to the first scene', () => {
      expect(getChristmasSceneAt(-1)).toBe('connection');
    });
  });
});
