import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import definitions from '../src/block-definitions.json' with {type: 'json'};
import {HtmlExtension} from '../src/extension.js';
import {japaneseTags} from '../src/japanese.js';

const stub = (unsandboxed: boolean, language = 'en'): void => {
  vi.stubGlobal('Scratch', {
    extensions: {unsandboxed},
    BlockType: {REPORTER: 'reporter', BOOLEAN: 'boolean', COMMAND: 'command', LOOP: 'loop'},
    ArgumentType: {STRING: 'string'},
    Cast: {toString: String},
    translate: Object.assign((message: string) => message, {language})
  });
};

type Step = (thread: object) => void;
type Info = {blocks: {opcode: string; branchIconURI?: null}[]; menus: {tags: {items: unknown[]}}};

let extension: HtmlExtension;
beforeEach(() => {
  stub(true);
  extension = new HtmlExtension();
});
afterEach(() => vi.unstubAllGlobals());

const utility = (thread: object, startBranch = vi.fn()) => ({thread, stackFrame: {} as Record<string, unknown>, startBranch});
/** Run a C-shaped block as the VM does: once before the blocks inside, and once after them. */
const surround = (run: (util: ReturnType<typeof utility>) => void, steps: Step[]): Step => (thread) => {
  const util = utility(thread);
  run(util);
  expect(util.startBranch.mock.calls).toEqual([[1, 'immediate']]);
  steps.forEach((step) => step(thread));
  run(util);
  expect(util.startBranch).toHaveBeenCalledTimes(1);
};
const page = (NAME: string, ...steps: Step[]) => surround((util) => extension.buildPage({NAME, TITLE: 'A & B'}, util), steps);
const part = (NAME: string, ...steps: Step[]) => surround((util) => extension.buildPart({NAME}, util), steps);
const tag = (TAG: string, ...steps: Step[]) => surround((util) => extension.nestElement({TAG}, util), steps);
const put = (CONTENT: unknown): Step => (thread) => extension.addContent({CONTENT}, utility(thread));
const say = (TAG: string, CONTENT: unknown): Step => (thread) => extension.addElement({TAG, CONTENT}, utility(thread));
const attribute = (NAME: string, VALUE: string): Step => (thread) => extension.setElementAttribute({NAME, VALUE}, utility(thread));
const css = (CSS: string): Step => (thread) => extension.addStyle({CSS}, utility(thread));
const place = (NAME: string): Step => (thread) => extension.addPart({NAME}, utility(thread));
const htmlOf = (NAME: string, thread: object = {}): string => extension.builtHtml({NAME}, utility(thread));

describe('C-shaped blocks', () => {
  it('nests elements in the order in which the blocks run', () => {
    part('list', tag('ul', attribute('class', 'works'), tag('li', put('<b>')), say('li', 'two')), say('p', 'end'))({});
    expect(htmlOf('list')).toBe('<ul class="works"><li>&lt;b&gt;</li><li>two</li></ul><p>end</p>');
  });

  it('builds a page with its head, wherever the style is added', () => {
    page('page', attribute('class', 'dark'), tag('main', css('a{}</style>'), say('h1', 'Hi')))({});
    expect(htmlOf('page')).toBe(
      '<!doctype html><html><head><meta charset="utf-8"><meta content="width=device-width" name="viewport">' +
        '<title>A &amp; B</title><style>a{}<\\/style></style></head><body class="dark"><main><h1>Hi</h1></main></body></html>'
    );
  });

  it('accepts fragments of the reporter blocks, and parts built before or inside', () => {
    const thread = {};
    part('card', css('p{}'), put(extension.image({SRC: '/a.png', ALT: 'a'})))(thread);
    page('page', place('card'), part('inner', say('p', 'x')), place('inner'))(thread);
    expect(htmlOf('page')).toContain('<body><style>p{}</style><img alt="a" src="/a.png"><p>x</p></body>');
  });

  it('starts again each time a block in a loop runs', () => {
    const thread = {};
    const build = part('a', say('p', '1'));
    build(thread);
    build(thread);
    expect(htmlOf('a')).toBe('<p>1</p>');
  });

  it('keeps scripts that build the same name apart', () => {
    const [one, two] = [{}, {}];
    const other = part('page', say('p', 'two'));
    part('page', say('p', 'one'), () => other(two))(one);
    other(two);
    expect([htmlOf('page', one), htmlOf('page', two), htmlOf('page')]).toEqual(['<p>one</p>', '<p>two</p>', '<p>two</p>']);
  });

  it('closes elements left open by a custom block that stopped early', () => {
    part('a', tag('div', (thread) => extension.nestElement({TAG: 'p'}, utility(thread))), say('p', 'after'))({});
    expect(htmlOf('a')).toBe('<div><p></p></div><p>after</p>');
  });

  it.each<[string, Step, string]>([
    ['outside a build block', put('x'), 'inside a block that builds HTML'],
    ['an unsafe tag', part('a', tag('script')), 'Unsafe or invalid HTML tag'],
    ['an event handler', part('a', tag('p', attribute('onclick', 'x'))), 'Unsafe or invalid HTML attribute'],
    ['an unsafe URL', part('a', tag('a', attribute('href', 'javascript:x'))), 'Unsafe URL'],
    ['an attribute of a part', part('a', attribute('class', 'x')), 'inside an element'],
    ['content in a void element', part('a', tag('br', put('x'))), 'br cannot contain'],
    ['a page in a part', part('a', page('b')), 'cannot be built inside'],
    ['a missing part', part('a', place('none')), 'No part named none']
  ])('rejects %s', (_name, step, message) => {
    expect(() => step({})).toThrow(message);
  });

  it('returns nothing for a name that was not built', () => {
    expect(htmlOf('none')).toBe('');
  });
});

describe('block list', () => {
  const info = () => new HtmlExtension().getInfo() as Info;

  it('offers the C-shaped blocks only outside the sandbox', () => {
    const all = info().blocks.map(({opcode}) => opcode);
    expect(all).toEqual(definitions.blocks.map(({opcode}) => opcode));
    stub(false);
    const sandboxed = info().blocks.map(({opcode}) => opcode);
    expect(all.filter((opcode) => !sandboxed.includes(opcode))).toEqual(all.slice(0, 9));
    expect(definitions.blocks.filter(({opcode, blockType}) => sandboxed.includes(opcode) && !/REPORTER|BOOLEAN/u.test(blockType))).toEqual([]);
  });

  it('shows no loop arrow', () => {
    expect(info().blocks.filter((block) => block.branchIconURI === null).map(({opcode}) => opcode)).toEqual(['buildPage', 'buildPart', 'nestElement']);
  });

  it('explains every tag in Japanese', () => {
    expect(Object.keys(japaneseTags)).toEqual(definitions.menus.tags.items);
    stub(true, 'ja');
    expect(info().menus.tags.items[0]).toEqual({text: '見出し部分 header', value: 'header'});
  });
});
