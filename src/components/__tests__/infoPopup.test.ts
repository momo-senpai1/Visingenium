import { describe, expect, it } from 'vitest';
import { placePopup } from '@/components/InfoPopup';
import { MODULE_TEXT } from '@/content/modules';
import { SECTIONS, topicsOf } from '@/content/nav';

const at = (left: number, top: number) => ({ left, right: left + 14, top, bottom: top + 14 });

describe('info popup', () => {
  it('opens right of the symbol, left of it when there is no room', () => {
    expect(placePopup(at(100, 200), 300, 100, 1280, 800)).toEqual({ left: 118, top: 196 });
    expect(placePopup(at(1200, 200), 300, 100, 1280, 800)).toEqual({ left: 896, top: 196 });
  });
  it('opens below on a phone, above near the bottom', () => {
    expect(placePopup(at(150, 200), 300, 100, 375, 800)).toEqual({ left: 67, top: 218 });
    expect(placePopup(at(150, 750), 300, 100, 375, 800)).toEqual({ left: 67, top: 646 });
  });
  it('has a text for every topic', () => {
    const routes = SECTIONS.flatMap((x) => topicsOf(x.id)).map((i) => i.route);
    expect(routes.filter((r) => !MODULE_TEXT[r]?.info)).toEqual([]);
  });
});
