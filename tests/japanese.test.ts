import {describe, expect, it} from 'vitest';
import definitions from '../src/block-definitions.json' with {type: 'json'};
import {isJapanese, japanese, japaneseName, japaneseSecond} from '../src/japanese.js';

/** Names that are written the same way in Japanese. The tags follow a Japanese word, as in the menu. */
const NAMES = /HTTP|HTML|JSON|URL|ID|Markdown|React|TurboWarp|Scratch|(?<=\n情報部分 )head|(?<=本文 )body/gu;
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

  it('never starts a label with a digit', () => {
    // The editor puts the icon of the extension before the label as `%2`, so `1行` would be read as `%21`:
    // the block cannot be made, and the palette stops before it places any block.
    for (const label of [...Object.values(japanese), ...definitions.blocks.map(({text}) => text)]) expect(label).not.toMatch(/^\d/u);
  });

  it('labels the second group of every block that has one', () => {
    const two = definitions.blocks.filter((block) => 'secondText' in block).map(({opcode}) => opcode);
    expect(Object.keys(japaneseSecond)).toEqual(two);
    for (const label of Object.values(japaneseSecond)) expect(label.replace(NAMES, '')).not.toMatch(/[A-Za-z]/u);
  });

  it('is used for Japanese only', () => {
    expect(japaneseName).toMatch(/[ぁ-んァ-ヶ一-龠]/u);
    expect(['ja', 'ja-Hira', 'ja-JP', 'en', 'jam', undefined].map((language) => isJapanese(language === undefined ? {} : {language}))).toEqual([true, true, true, false, false, false]);
  });
});
