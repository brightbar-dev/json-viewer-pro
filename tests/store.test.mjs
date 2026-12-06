// The Chrome Web Store listing is edited by hand on the dashboard, so nothing else checks the files it is
// uploaded from. These tests keep store/cws.json and the assets it names consistent with what the store
// accepts and with what the repository says about itself.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const cws = JSON.parse(readFileSync(resolve(ROOT, 'store/cws.json'), 'utf8'));

/** Width, height, bit depth and colour type from a PNG's IHDR chunk (colour type 2 is RGB, 6 is RGBA). */
function pngHeader(file) {
  const b = readFileSync(resolve(ROOT, file));
  expect(b.subarray(0, 8).toString('hex'), `${file} is a PNG`).toBe('89504e470d0a1a0a');
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), depth: b[24], colorType: b[25] };
}

describe('store/cws.json', () => {
  it('has a description inside the store limit that leads with trust and big-file speed', () => {
    const d = cws.description;
    expect(d.length).toBeLessThanOrEqual(16000);
    const lead = d.split('\n')[0];
    expect(lead).toMatch(/no tracking/i);
    expect(lead).toMatch(/16 MB/);
    expect(lead).toMatch(/under a second/);
  });

  it('describes the licence accurately: source available, not open source', () => {
    expect(cws.description).toContain('Source available under FSL-1.1-MIT');
    expect(cws.description).not.toMatch(/open[- ]source/i);
  });

  it('keeps the network-check and permission claims the build enforces', () => {
    expect(cws.description).toMatch(/automated check that fails if the code contains a network API/);
    expect(cws.description).toMatch(/One API permission, storage/);
  });

  it('names no other extension', () => {
    expect(cws.description).not.toMatch(/json ?vue|json formatter|callumlocke|postman|addonise|jsonview/i);
  });

  it('lists a first screenshot for people switching viewers, and every asset exists at store size', () => {
    const shots = cws.listing_assets.screenshots;
    expect(shots[0]).toBe('store/screenshots/01-switching-viewers.png');
    expect(new Set(shots).size).toBe(shots.length);
    expect(shots.length).toBeLessThanOrEqual(5); // the store takes at most five screenshots
    for (const f of shots) {
      expect(existsSync(resolve(ROOT, f)), f).toBe(true);
      expect(pngHeader(f), f).toEqual({ width: 1280, height: 800, depth: 8, colorType: 2 });
    }
  });

  it('lists promo tiles at the sizes the store asks for, without alpha', () => {
    expect(pngHeader(cws.listing_assets.small_promo_tile)).toMatchObject({ width: 440, height: 280, colorType: 2 });
    expect(pngHeader(cws.listing_assets.marquee_promo_tile)).toMatchObject({ width: 1400, height: 560, colorType: 2 });
  });
});
