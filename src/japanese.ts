/**
 * The Japanese labels of every block, by opcode. They are chosen here rather than registered with
 * `Scratch.translate.setup`, which replaces every registered message: extensions bundled into one
 * share that function, and would erase each other's labels.
 */
export const japanese: Readonly<Record<string, string>> = {
  buildHtmlPage: 'ページ [NAME] を組み立てる\n情報部分 head',
  buildPage: 'ページ [NAME] を組み立てる 題名 [TITLE]',
  buildPart: '部品 [NAME] を組み立てる',
  setPageTitle: 'ページの題名を [TITLE] にする',
  nestElement: '[TAG]',
  addElement: '[TAG] に [CONTENT] と書く',
  addContent: '[CONTENT] を置く',
  addPart: '部品 [NAME] を置く',
  setElementAttribute: 'このタグの [NAME] を [VALUE] にする',
  addStyle: '見た目 [CSS] を加える',
  builtHtml: '[NAME] の HTML',
  text: '文字 [TEXT]',
  element: '要素 [TAG] 中身 [CONTENT]',
  withAttribute: '[ELEMENT] の属性 [NAME] を [VALUE] にしたもの',
  concat: '[LEFT] の次に [RIGHT]',
  render: 'HTML [FRAGMENT] の文字列',
  renderWithValidation: '検査した HTML [FRAGMENT] の文字列',
  lastValidationErrors: '直前の HTML の検査で見つかった誤り',
  lastRenderHasValidationErrors: '直前の HTML に誤りがある',
  validateHtml: 'HTML [FRAGMENT] の検査結果',
  isValidHtml: 'HTML [FRAGMENT] は正しい',
  link: 'リンク [CONTENT] 行き先 [URL]',
  externalLink: '新しいタブで開くリンク [CONTENT] 行き先 [URL]',
  image: '画像 [SRC] 説明 [ALT]',
  turbowarpProjectFrame: 'TurboWarp の作品 [PROJECT_ID] 題名 [TITLE] 幅 [WIDTH] 高さ [HEIGHT]',
  scratchProjectFrame: 'Scratch の作品 [PROJECT_ID] 題名 [TITLE] 幅 [WIDTH] 高さ [HEIGHT]',
  packagedProjectFrame: '書き出した作品 [SRC] 題名 [TITLE] 幅 [WIDTH] 高さ [HEIGHT]',
  html: 'ページ全体 [CONTENT]',
  head: 'ページの情報 [CONTENT]',
  body: 'ページの本文 [CONTENT]',
  title: 'ページの題名 [CONTENT]',
  style: '見た目の指定 [CSS]',
  h1: '見出し1 [CONTENT]',
  h2: '見出し2 [CONTENT]',
  h3: '見出し3 [CONTENT]',
  h4: '見出し4 [CONTENT]',
  h5: '見出し5 [CONTENT]',
  h6: '見出し6 [CONTENT]',
  p: '段落 [CONTENT]',
  div: 'まとまり [CONTENT]',
  span: '文中のまとまり [CONTENT]',
  ul: '箇条書き [CONTENT]',
  ol: '番号付きの一覧 [CONTENT]',
  li: '一覧の項目 [CONTENT]',
  table: '表 [CONTENT]',
  tr: '表の行 [CONTENT]',
  th: '表の見出し [CONTENT]',
  td: '表のセル [CONTENT]',
  form: '入力フォーム [CONTENT]',
  label: '入力欄の名前 [CONTENT]',
  input: '入力欄（1行）',
  textarea: '複数行の入力欄 [CONTENT]',
  select: '選択メニュー [CONTENT]',
  option: '選択肢 [CONTENT]',
  button: 'ボタン [CONTENT]'
};

/** What each tag in the menu is for. The menu shows it before the tag. */
export const japaneseTags: Readonly<Record<string, string>> = {
  header: '見出し部分',
  main: '本文',
  footer: '下の部分',
  nav: '案内',
  section: '区切り',
  article: '記事',
  div: 'まとまり',
  h1: '見出し1',
  h2: '見出し2',
  h3: '見出し3',
  p: '段落',
  span: '文中のまとまり',
  a: 'リンク',
  ul: '箇条書き',
  ol: '番号付きの一覧',
  li: '一覧の項目',
  table: '表',
  tr: '表の行',
  th: '表の見出し',
  td: '表のセル',
  form: '入力フォーム',
  label: '入力欄の名前',
  button: 'ボタン'
};

/** The labels between the two groups of blocks inside, by opcode. Tags are named as in the menu. */
export const japaneseSecond: Readonly<Record<string, string>> = {
  buildHtmlPage: '本文 body'
};

export const japaneseName = 'HTML の組み立て';

/** Whether the editor shows Japanese. Read on every call, because the language can change. */
export function isJapanese(translate: {readonly language?: string}): boolean {
  return /^ja(?:-|$)/iu.test(translate.language ?? '');
}
