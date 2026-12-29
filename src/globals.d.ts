interface TurboWarpExtension {
  getInfo(): Record<string, unknown>;
}

interface ScratchBlockUtility {
  /** The script that runs the block. */
  readonly thread: object;
  /** What the block keeps between the runs of one use. */
  readonly stackFrame: Record<string, unknown>;
  /**
   * Run the blocks inside. `true` runs the block again afterwards, one frame later. Hosts that know
   * `'immediate'` run it again at once, and others treat it as `true`.
   */
  startBranch(branch: number, isLoop: boolean | 'immediate'): void;
}

interface ScratchTranslate {
  /** The language of the editor, such as `ja`. */
  readonly language?: string;
  (text: string): string;
  (message: {default: string; description?: string}, placeholders?: Record<string, string | number>): string;
}

interface ScratchApi {
  extensions: {
    unsandboxed: boolean;
    register(extension: TurboWarpExtension): void;
  };
  BlockType: Record<'COMMAND' | 'REPORTER' | 'BOOLEAN' | 'HAT' | 'LOOP', string>;
  ArgumentType: Record<'STRING' | 'NUMBER' | 'BOOLEAN', string>;
  Cast: {
    toString(value: unknown): string;
    toNumber(value: unknown): number;
    toBoolean(value: unknown): boolean;
  };
  translate: ScratchTranslate;
}

declare const Scratch: ScratchApi;
