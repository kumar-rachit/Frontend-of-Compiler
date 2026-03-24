export type TokenType = 'KEYWORD' | 'IDENTIFIER' | 'NUMBER' | 'OPERATOR' | 'PUNCTUATION' | 'PREPROCESSOR' | 'UNKNOWN';

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

export interface SymbolTableEntry {
  name: string;
  type: string;
  kind: 'variable' | 'array' | 'function';
  size?: number;
  value?: any;
  scope: string;
  line: number;
}

export interface ParseNode {
  name: string;
  children?: ParseNode[];
  value?: string;
}

export interface AnalysisResult {
  tokens: Token[];
  parseTree: ParseNode | null;
  symbolTable: SymbolTableEntry[];
  threeAddressCode: string[];
  errors: string[];
}
