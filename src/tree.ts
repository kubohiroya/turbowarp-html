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

/** Builds HTML from the order in which C-shaped blocks open and close, one tree for each script. */
export class HtmlTree {
  private readonly open: OpenNode[] = [];
  private head: HtmlFragment | undefined;

  public get depth(): number {
    return this.open.length;
  }

  public openPart(): void {
    this.open.push({shell: undefined, content: empty});
  }

  public openPage({title}: PageOptions): void {
    if (this.open.length > 0) throw new TypeError('A page cannot be built inside other HTML.');
    this.head = [
      withAttribute(element('meta'), 'charset', 'utf-8'),
      withAttribute(withAttribute(element('meta'), 'name', 'viewport'), 'content', 'width=device-width'),
      element('title', {kind: 'text', value: title})
    ].reduce<HtmlFragment>(concat, empty);
    this.open.push({shell: element('body'), content: empty});
  }

  public openElement(tagName: string): void {
    const shell = element(tagName);
    this.requireContainer();
    this.open.push({shell, content: empty});
  }

  public add(fragment: HtmlFragment): void {
    const node = this.requireContainer();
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
    if (this.head) this.head = concat(this.head, style);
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
    const head = element('head', this.head ?? empty);
    this.head = undefined;
    return element('html', [head, body]);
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
