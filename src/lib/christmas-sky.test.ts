import { createSky, getAnchor, getSkyLayout } from './christmas-sky';

describe('christmas-sky', () => {
  describe('createSky', () => {
    it('should create the same sky for the same seed', () => {
      expect(createSky(7).field).toEqual(createSky(7).field);
    });

    it('should create five isotype stars and a ring of sixteen', () => {
      const sky = createSky();

      expect(sky.mark).toHaveLength(5);
      expect(sky.ring).toHaveLength(16);
    });
  });

  describe('getSkyLayout', () => {
    it('should keep the nativity inside a phone viewport', () => {
      const layout = getSkyLayout(390, 844);
      const nativityWidth = 400 * layout.nativity.scale;

      expect(layout.nativity.x).toBeGreaterThanOrEqual(0);
      expect(layout.nativity.x + nativityWidth).toBeLessThanOrEqual(390);
    });

    it('should cap the number of field stars on large screens', () => {
      expect(getSkyLayout(2560, 1440).fieldCount).toBe(120);
    });
  });

  describe('getAnchor', () => {
    const layout = getSkyLayout(1440, 900);

    it.each([
      [0, layout.anchors[0]],
      [1, layout.anchors[1]],
      [2, layout.anchors[2]]
    ])('should place the star on anchor %s', (anchor, expected) => {
      expect(getAnchor(layout, anchor)).toEqual(expected);
    });

    it('should move the star between anchors', () => {
      const midway = getAnchor(layout, 0.5);

      expect(midway.y).toBeLessThan(layout.anchors[0].y);
      expect(midway.y).toBeGreaterThan(layout.anchors[1].y);
    });
  });
});
