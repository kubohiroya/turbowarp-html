import {concat, element, empty, isVoidElement, withAttribute, type HtmlElement, type HtmlFragment} from './html.js';

/** An element that is still being filled. Its children are settled when it closes. */
interface OpenNode {
  /** The element without children, or `undefined` for a part, which has no element of its own. */
  shell: HtmlElement | undefined;
  content: HtmlFragment;
}

export interface PageOptions {
  readonly title: string;
}

/** The elements that a browser keeps in the head. The title has a method of its own. */
const HEAD_ELEMENTS: ReadonlySet<string> = new Set(['base', 'link', 'meta', 'noscript', 'style', 'template']);

/** Builds HTML from the order in which C-shaped blocks open and close, one tree for each script. */
export class HtmlTree {
  private readonly open: OpenNode[] = [];
  private title: string | undefined;
  /** The finished head of the page, while its body is being filled. */
  private head: HtmlElement | undefined;

  public get depth(): number {
    return this.open.length;
  }

  public openPart(): void {
    this.open.push({shell: undefined, content: empty});
  }

  /** Open a page at its head. `openBody` follows. */
  public openPage({title}: PageOptions): void {
    if (this.open.length > 0) throw new TypeError('A page cannot be built inside other HTML.');
    this.title = title;
    this.open.push({shell: element('head'), content: empty});
  }

  /** Set the title of the page, from its head or its body. The last title counts. */
  public setTitle(title: string): void {
    this.current();
    if (this.title === undefined) throw new TypeError('A title can only be set inside a page.');
    this.title = title;
  }

  /** Close the head of the page, and go on with its body. */
  public openBody(): void {
    this.head = this.closeTo(0) as HtmlElement;
    this.open.push({shell: element('body'), content: empty});
  }

  public openElement(tagName: string): void {
    const shell = element(tagName);
    this.requireContainer();
    this.open.push({shell, content: empty});
  }

  public add(fragment: HtmlFragment): void {
    const node = this.requireContainer();
    if (node.shell?.tagName === 'head') requireHeadContent(fragment);
    node.content = concat(node.content, fragment);
  }

  public setAttribute(name: string, value: string): void {
    const node = this.current();
    if (!node.shell) throw new TypeError('Attributes can only be set inside an element.');
    node.shell = withAttribute(node.shell, name, value);
  }

  /** Styles belong to the head of a page. A part has no head, so it keeps them where they are. */
  public addStyle(css: string): void {
    const style = element('style', {kind: 'text', value: css});
    this.current();
    if (this.head) this.head = {...this.head, children: [...this.head.children, style]};
    else this.add(style);
  }

  /** Close everything opened after `depth`, and return the outermost result. */
  public closeTo(depth: number): HtmlFragment {
    let closed: HtmlFragment = empty;
    while (this.open.length > depth) {
      const {shell, content} = this.current();
      closed = shell ? {...shell, children: element(shell.tagName, content).children} : content;
      this.open.pop();
      if (this.open.length > depth) this.add(closed);
    }
    return closed;
  }

  /** Close the page opened at the bottom, with its head. */
  public closePage(): HtmlFragment {
    const body = this.closeTo(0);
    const head = this.head ?? element('head');
    const start = [
      withAttribute(element('meta'), 'charset', 'utf-8'),
      withAttribute(withAttribute(element('meta'), 'name', 'viewport'), 'content', 'width=device-width'),
      element('title', {kind: 'text', value: this.title ?? ''})
    ];
    this.head = undefined;
    this.title = undefined;
    return element('html', [{...head, children: [...start, ...head.children]}, body]);
  }

  private current(): OpenNode {
    const node = this.open.at(-1);
    if (!node) throw new TypeError('This block must be inside a block that builds HTML.');
    return node;
  }

  private requireContainer(): OpenNode {
    const node = this.current();
    if (node.shell && isVoidElement(node.shell.tagName)) {
      throw new TypeError(`${node.shell.tagName} cannot contain other HTML.`);
    }
    return node;
  }
}

/** A browser moves anything else to the body, together with all that follows it. */
function requireHeadContent(fragment: HtmlFragment): void {
  if (fragment.kind === 'sequence') fragment.children.forEach(requireHeadContent);
  if (fragment.kind === 'text' && fragment.value.trim() !== '') {
    throw new TypeError('Text cannot be placed in the head. Place it in the body.');
  }
  if (fragment.kind === 'element' && !HEAD_ELEMENTS.has(fragment.tagName)) {
    throw new TypeError(`${fragment.tagName} cannot be placed in the head. Place it in the body.`);
  }
}
