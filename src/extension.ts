import {extensionConfig} from './config';
import definitions from './block-definitions.json';
import {isJapanese, japanese, japaneseName, japaneseSecond, japaneseTags} from './japanese.js';
import {
  body,
  button,
  concat,
  div,
  element,
  externalLink,
  form,
  h1,
  h2,
  h3,
  h4,
  h5,
  h6,
  head,
  getLastRenderValidationErrorText,
  getLastRenderValidationErrors,
  html,
  image,
  input,
  label,
  li,
  link,
  ol,
  option,
  p,
  packagedProjectFrame,
  render,
  renderWithValidation,
  scratchProjectFrame,
  select,
  span,
  style,
  table,
  td,
  textarea,
  text,
  th,
  title,
  tr,
  turbowarpProjectFrame,
  ul,
  formatValidationResult,
  isValid,
  validate,
  withAttribute,
  type HtmlFragment
} from './html';
import {HtmlTree} from './tree.js';

type BlockTypeName = 'REPORTER' | 'BOOLEAN' | 'COMMAND' | 'LOOP';
type ArgumentTypeName = 'STRING';

interface DefinitionArgument {
  type: ArgumentTypeName;
  defaultValue: string;
  menu?: string;
}

interface BlockDefinition {
  opcode: string;
  blockType: BlockTypeName;
  text: string;
  /** The label between the first group of blocks inside and the second. */
  secondText?: string;
  /** Kept for saved projects only. */
  hideFromPalette?: boolean;
  description: string;
  arguments: Record<string, DefinitionArgument>;
}

const SERIALIZED_PREFIX = 'turbowarp-html:v1:';
const DOCTYPE = '<!doctype html>';
const blockDefinitions = definitions.blocks as readonly BlockDefinition[];
/** Blocks that build a tree follow the running script, which a sandboxed extension cannot see. */
const treeOpcodes: ReadonlySet<string> = new Set([
  'buildHtmlPage', 'buildPage', 'buildPart', 'setPageTitle', 'nestElement', 'addElement', 'addContent', 'addPart', 'setElementAttribute', 'addStyle', 'builtHtml'
]);

interface Built {
  readonly fragment: HtmlFragment;
  readonly isPage: boolean;
}

export class HtmlExtension implements TurboWarpExtension {
  private readonly trees = new WeakMap<object, HtmlTree>();
  /** What each script built. Scripts that answer requests at the same time use the same names. */
  private readonly builtByThread = new WeakMap<object, Map<string, Built>>();
  private readonly built = new Map<string, Built>();

  public getInfo(): Record<string, unknown> {
    return {
      id: extensionConfig.id,
      name: isJapanese(Scratch.translate) ? japaneseName : Scratch.translate(definitions.extensionName),
      docsURI: extensionConfig.docsURI,
      blockIconURI: extensionConfig.blockIconURI,
      blocks: blockDefinitions
        .filter((block) => Scratch.extensions.unsandboxed || !treeOpcodes.has(block.opcode))
        .map((block) => this.toScratchBlock(block)),
      menus: {tags: {acceptReporters: definitions.menus.tags.acceptReporters, items: this.tagItems()}}
    };
  }

  /** The blocks inside come in two groups, as those of `if else` do: the head, and the body. */
  public buildHtmlPage(args: {NAME: unknown}, util: ScratchBlockUtility): void {
    this.nest(
      util,
      (tree) => tree.openPage({title: Scratch.Cast.toString(args.NAME)}),
      (tree) => this.keep(util, args.NAME, {fragment: tree.closePage(), isPage: true}),
      (tree) => tree.openBody()
    );
  }

  /** The earlier form of `buildHtmlPage`. Its only group of blocks is the body. */
  public buildPage(args: {NAME: unknown; TITLE: unknown}, util: ScratchBlockUtility): void {
    this.nest(
      util,
      (tree) => {
        tree.openPage({title: Scratch.Cast.toString(args.TITLE)});
        tree.openBody();
      },
      (tree) => this.keep(util, args.NAME, {fragment: tree.closePage(), isPage: true})
    );
  }

  public buildPart(args: {NAME: unknown}, util: ScratchBlockUtility): void {
    this.nest(
      util,
      (tree) => tree.openPart(),
      (tree, depth) => this.keep(util, args.NAME, {fragment: tree.closeTo(depth), isPage: false})
    );
  }

  public setPageTitle(args: {TITLE: unknown}, util: ScratchBlockUtility): void {
    this.treeOf(util).setTitle(Scratch.Cast.toString(args.TITLE));
  }

  public nestElement(args: {TAG: unknown}, util: ScratchBlockUtility): void {
    this.nest(
      util,
      (tree) => tree.openElement(Scratch.Cast.toString(args.TAG)),
      (tree, depth) => tree.add(tree.closeTo(depth))
    );
  }

  public addElement(args: {TAG: unknown; CONTENT: unknown}, util: ScratchBlockUtility): void {
    this.treeOf(util).add(element(Scratch.Cast.toString(args.TAG), decodeOrText(args.CONTENT)));
  }

  public addContent(args: {CONTENT: unknown}, util: ScratchBlockUtility): void {
    this.treeOf(util).add(decodeOrText(args.CONTENT));
  }

  public addPart(args: {NAME: unknown}, util: ScratchBlockUtility): void {
    const part = this.find(util, args.NAME);
    if (!part) throw new TypeError(`No part named ${Scratch.Cast.toString(args.NAME)} has been built.`);
    if (part.isPage) throw new TypeError('A page cannot be placed inside other HTML.');
    this.treeOf(util).add(part.fragment);
  }

  public setElementAttribute(args: {NAME: unknown; VALUE: unknown}, util: ScratchBlockUtility): void {
    this.treeOf(util).setAttribute(Scratch.Cast.toString(args.NAME), Scratch.Cast.toString(args.VALUE));
  }

  public addStyle(args: {CSS: unknown}, util: ScratchBlockUtility): void {
    this.treeOf(util).addStyle(Scratch.Cast.toString(args.CSS));
  }

  public builtHtml(args: {NAME: unknown}, util: ScratchBlockUtility): string {
    const built = this.find(util, args.NAME);
    return built ? `${built.isPage ? DOCTYPE : ''}${render(built.fragment)}` : '';
  }

  public text(args: {TEXT: unknown}): string {
    return encode(text(Scratch.Cast.toString(args.TEXT)));
  }

  public element(args: {TAG: unknown; CONTENT: unknown}): string {
    return encode(element(Scratch.Cast.toString(args.TAG), decodeOrText(args.CONTENT)));
  }

  public withAttribute(args: {ELEMENT: unknown; NAME: unknown; VALUE: unknown}): string {
    return encode(
      withAttribute(
        decodeRequired(args.ELEMENT),
        Scratch.Cast.toString(args.NAME),
        Scratch.Cast.toString(args.VALUE)
      )
    );
  }

  public concat(args: {LEFT: unknown; RIGHT: unknown}): string {
    return encode(concat(decodeOrText(args.LEFT), decodeOrText(args.RIGHT)));
  }

  public render(args: {FRAGMENT: unknown}): string {
    return render(decodeOrText(args.FRAGMENT));
  }

  public renderWithValidation(args: {FRAGMENT: unknown}): string {
    return renderWithValidation(decodeOrText(args.FRAGMENT));
  }

  public lastValidationErrors(): string {
    return getLastRenderValidationErrorText();
  }

  public lastRenderHasValidationErrors(): boolean {
    return getLastRenderValidationErrors().length > 0;
  }

  public validateHtml(args: {FRAGMENT: unknown}): string {
    return formatValidationResult(validate(decodeOrText(args.FRAGMENT)));
  }

  public isValidHtml(args: {FRAGMENT: unknown}): boolean {
    return isValid(decodeOrText(args.FRAGMENT));
  }

  public link(args: {CONTENT: unknown; URL: unknown}): string {
    return encode(link(decodeOrText(args.CONTENT), Scratch.Cast.toString(args.URL)));
  }

  public externalLink(args: {CONTENT: unknown; URL: unknown}): string {
    return encode(externalLink(decodeOrText(args.CONTENT), Scratch.Cast.toString(args.URL)));
  }

  public image(args: {SRC: unknown; ALT: unknown}): string {
    return encode(image(Scratch.Cast.toString(args.SRC), Scratch.Cast.toString(args.ALT)));
  }

  public turbowarpProjectFrame(args: {
    PROJECT_ID: unknown;
    TITLE: unknown;
    WIDTH: unknown;
    HEIGHT: unknown;
  }): string {
    return encode(
      turbowarpProjectFrame(
        Scratch.Cast.toString(args.PROJECT_ID),
        Scratch.Cast.toString(args.TITLE),
        Scratch.Cast.toString(args.WIDTH),
        Scratch.Cast.toString(args.HEIGHT)
      )
    );
  }

  public scratchProjectFrame(args: {
    PROJECT_ID: unknown;
    TITLE: unknown;
    WIDTH: unknown;
    HEIGHT: unknown;
  }): string {
    return encode(
      scratchProjectFrame(
        Scratch.Cast.toString(args.PROJECT_ID),
        Scratch.Cast.toString(args.TITLE),
        Scratch.Cast.toString(args.WIDTH),
        Scratch.Cast.toString(args.HEIGHT)
      )
    );
  }

  public packagedProjectFrame(args: {SRC: unknown; TITLE: unknown; WIDTH: unknown; HEIGHT: unknown}): string {
    return encode(
      packagedProjectFrame(
        Scratch.Cast.toString(args.SRC),
        Scratch.Cast.toString(args.TITLE),
        Scratch.Cast.toString(args.WIDTH),
        Scratch.Cast.toString(args.HEIGHT)
      )
    );
  }

  public html(args: {CONTENT: unknown}): string {
    return encode(html(decodeOrText(args.CONTENT)));
  }

  public head(args: {CONTENT: unknown}): string {
    return encode(head(decodeOrText(args.CONTENT)));
  }

  public body(args: {CONTENT: unknown}): string {
    return encode(body(decodeOrText(args.CONTENT)));
  }

  public title(args: {CONTENT: unknown}): string {
    return encode(title(decodeOrText(args.CONTENT)));
  }

  public style(args: {CSS: unknown}): string {
    return encode(style(Scratch.Cast.toString(args.CSS)));
  }

  public h1(args: {CONTENT: unknown}): string {
    return encode(h1(decodeOrText(args.CONTENT)));
  }

  public h2(args: {CONTENT: unknown}): string {
    return encode(h2(decodeOrText(args.CONTENT)));
  }

  public h3(args: {CONTENT: unknown}): string {
    return encode(h3(decodeOrText(args.CONTENT)));
  }

  public h4(args: {CONTENT: unknown}): string {
    return encode(h4(decodeOrText(args.CONTENT)));
  }

  public h5(args: {CONTENT: unknown}): string {
    return encode(h5(decodeOrText(args.CONTENT)));
  }

  public h6(args: {CONTENT: unknown}): string {
    return encode(h6(decodeOrText(args.CONTENT)));
  }

  public p(args: {CONTENT: unknown}): string {
    return encode(p(decodeOrText(args.CONTENT)));
  }

  public div(args: {CONTENT: unknown}): string {
    return encode(div(decodeOrText(args.CONTENT)));
  }

  public span(args: {CONTENT: unknown}): string {
    return encode(span(decodeOrText(args.CONTENT)));
  }

  public ul(args: {CONTENT: unknown}): string {
    return encode(ul(decodeOrText(args.CONTENT)));
  }

  public ol(args: {CONTENT: unknown}): string {
    return encode(ol(decodeOrText(args.CONTENT)));
  }

  public li(args: {CONTENT: unknown}): string {
    return encode(li(decodeOrText(args.CONTENT)));
  }

  public table(args: {CONTENT: unknown}): string {
    return encode(table(decodeOrText(args.CONTENT)));
  }

  public tr(args: {CONTENT: unknown}): string {
    return encode(tr(decodeOrText(args.CONTENT)));
  }

  public th(args: {CONTENT: unknown}): string {
    return encode(th(decodeOrText(args.CONTENT)));
  }

  public td(args: {CONTENT: unknown}): string {
    return encode(td(decodeOrText(args.CONTENT)));
  }

  public form(args: {CONTENT: unknown}): string {
    return encode(form(decodeOrText(args.CONTENT)));
  }

  public label(args: {CONTENT: unknown}): string {
    return encode(label(decodeOrText(args.CONTENT)));
  }

  public input(): string {
    return encode(input());
  }

  public textarea(args: {CONTENT: unknown}): string {
    return encode(textarea(decodeOrText(args.CONTENT)));
  }

  public select(args: {CONTENT: unknown}): string {
    return encode(select(decodeOrText(args.CONTENT)));
  }

  public option(args: {CONTENT: unknown}): string {
    return encode(option(decodeOrText(args.CONTENT)));
  }

  public button(args: {CONTENT: unknown}): string {
    return encode(button(decodeOrText(args.CONTENT)));
  }

  /**
   * Runs before the blocks inside a C-shaped block, and after them. With `openSecond`, the block has a
   * second group of blocks, and also runs between the two.
   */
  private nest(
    util: ScratchBlockUtility,
    open: (tree: HtmlTree) => void,
    close: (tree: HtmlTree, depth: number) => void,
    openSecond?: (tree: HtmlTree) => void
  ): void {
    const tree = this.treeOf(util);
    const depth = util.stackFrame.htmlDepth;
    if (typeof depth === 'number') {
      if (openSecond && !util.stackFrame.htmlSecond) {
        openSecond(tree);
        util.stackFrame.htmlSecond = true;
        util.startBranch(2, 'immediate');
        return;
      }
      delete util.stackFrame.htmlDepth;
      delete util.stackFrame.htmlSecond;
      close(tree, depth);
      return;
    }
    const before = tree.depth;
    open(tree);
    util.stackFrame.htmlDepth = before;
    util.startBranch(1, 'immediate');
  }

  private treeOf(util: ScratchBlockUtility): HtmlTree {
    const tree = this.trees.get(util.thread) ?? new HtmlTree();
    this.trees.set(util.thread, tree);
    return tree;
  }

  private keep(util: ScratchBlockUtility, name: unknown, built: Built): void {
    const key = Scratch.Cast.toString(name);
    const own = this.builtByThread.get(util.thread) ?? new Map<string, Built>();
    this.builtByThread.set(util.thread, own.set(key, built));
    this.built.set(key, built);
  }

  private find(util: ScratchBlockUtility, name: unknown): Built | undefined {
    const key = Scratch.Cast.toString(name);
    return this.builtByThread.get(util.thread)?.get(key) ?? this.built.get(key);
  }

  private tagItems(): unknown[] {
    const tags = definitions.menus.tags.items;
    if (!isJapanese(Scratch.translate)) return tags;
    return tags.map((value) => ({text: `${japaneseTags[value] ?? ''} ${value}`.trim(), value}));
  }

  private toScratchBlock(block: BlockDefinition): Record<string, unknown> {
    const inJapanese = isJapanese(Scratch.translate);
    const label = (inJapanese ? japanese[block.opcode] : undefined) ?? Scratch.translate(block.text);
    return {
      opcode: block.opcode,
      blockType: Scratch.BlockType[block.blockType],
      ...(block.secondText === undefined
        ? {text: label}
        : {
            text: [label, (inJapanese ? japaneseSecond[block.opcode] : undefined) ?? Scratch.translate(block.secondText)],
            branchCount: 2
          }),
      ...(block.hideFromPalette ? {hideFromPalette: true} : {}),
      // These blocks run once, so they do not show the arrow of a loop.
      ...(block.blockType === 'LOOP' ? {branchIconURI: null} : {}),
      arguments: Object.fromEntries(
        Object.entries(block.arguments).map(([name, argument]) => [
          name,
          {
            type: Scratch.ArgumentType[argument.type],
            defaultValue: argument.defaultValue,
            ...(argument.menu === undefined ? {} : {menu: argument.menu})
          }
        ])
      )
    };
  }
}

function encode(fragment: HtmlFragment): string {
  return `${SERIALIZED_PREFIX}${JSON.stringify(fragment)}`;
}

function decodeOrText(value: unknown): HtmlFragment {
  const raw = Scratch.Cast.toString(value);
  if (!raw.startsWith(SERIALIZED_PREFIX)) return text(raw);
  return parseFragment(raw.slice(SERIALIZED_PREFIX.length));
}

function decodeRequired(value: unknown): HtmlFragment {
  const raw = Scratch.Cast.toString(value);
  if (!raw.startsWith(SERIALIZED_PREFIX)) {
    throw new TypeError('Expected an HTML element value from this extension.');
  }
  return parseFragment(raw.slice(SERIALIZED_PREFIX.length));
}

function parseFragment(json: string): HtmlFragment {
  const parsed = JSON.parse(json) as HtmlFragment;
  if (!isFragment(parsed)) throw new TypeError('Invalid serialized HTML fragment.');
  return parsed;
}

function isFragment(value: unknown): value is HtmlFragment {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  if (record.kind === 'empty') return true;
  if (record.kind === 'text') return typeof record.value === 'string';
  if (record.kind === 'sequence') return Array.isArray(record.children) && record.children.every(isFragment);
  if (record.kind === 'element') {
    return (
      typeof record.tagName === 'string' &&
      typeof record.attributes === 'object' &&
      record.attributes !== null &&
      !Array.isArray(record.attributes) &&
      Object.values(record.attributes).every((entry) => typeof entry === 'string') &&
      Array.isArray(record.children) &&
      record.children.every(isFragment)
    );
  }
  return false;
}
