import {describe, expect, it} from 'vitest';
import definitions from '../src/block-definitions.json' with {type: 'json'};
import {isJapanese, japanese, japaneseName} from '../src/japanese.js';

/** Names that are written the same way in Japanese. */
const NAMES = /HTTP|HTML|JSON|URL|ID|Markdown|React|TurboWarp|Scratch/gu;
const placeholders = (text: string): string[] => [...text.matchAll(/\[([A-Z_]+)\]/gu)].map(([, name]) => name ?? '').sort();

describe('Japanese labels', () => {
  it('labels every block and no other', () => {
    expect(Object.keys(japanese).sort()).toEqual(definitions.blocks.map(({opcode}) => opcode).sort());
  });

  it.each(definitions.blocks.map(({opcode, text}) => [opcode, text]))('%s has the same inputs and no English', (opcode, text) => {
    const label = japanese[opcode] ?? '';
    expect(placeholders(label)).toEqual(placeholders(text));
    expect(label.replace(/\[[A-Z_]+\]/gu, '').replace(NAMES, '')).not.toMatch(/[A-Za-z]/u);
  });

  it('is used for Japanese only', () => {
    expect(japaneseName).toMatch(/[ぁ-んァ-ヶ一-龠]/u);
    expect(['ja', 'ja-Hira', 'ja-JP', 'en', 'jam', undefined].map((language) => isJapanese(language === undefined ? {} : {language}))).toEqual([true, true, true, false, false, false]);
  });
});
