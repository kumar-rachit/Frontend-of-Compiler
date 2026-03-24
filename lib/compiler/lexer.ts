import { Token, TokenType } from '../../types';

const KEYWORDS = ['int', 'float', 'char', 'if', 'else', 'while', 'for', 'return', 'void'];
const OPERATORS = ['==', '!=', '<=', '>=', '=', '+', '-', '*', '/', '<', '>', '&&', '||', '!'];
const PUNCTUATION = [';', '(', ')', '{', '}', ',', '[', ']'];

export class Lexer {
  private input: string;
  private pos: number = 0;
  private line: number = 1;
  private col: number = 1;

  constructor(input: string) {
    this.input = input;
  }

  private peek(): string {
    return this.input[this.pos] || '';
  }

  private advance(): string {
    const char = this.peek();
    this.pos++;
    if (char === '\n') {
      this.line++;
      this.col = 1;
    } else {
      this.col++;
    }
    return char;
  }

  public tokenize(): Token[] {
    const tokens: Token[] = [];

    while (this.pos < this.input.length) {
      const char = this.peek();

      if (/\s/.test(char)) {
        this.advance();
        continue;
      }

      const startLine = this.line;
      const startCol = this.col;

      // Preprocessor
      if (char === '#') {
        let value = '';
        while (this.peek() !== '\n' && this.pos < this.input.length) {
          value += this.advance();
        }
        tokens.push({ type: 'PREPROCESSOR', value, line: startLine, column: startCol });
        continue;
      }

      // Identifiers and Keywords
      if (/[a-zA-Z_]/.test(char)) {
        let value = '';
        while (/[a-zA-Z0-9_]/.test(this.peek())) {
          value += this.advance();
        }
        const type: TokenType = KEYWORDS.includes(value) ? 'KEYWORD' : 'IDENTIFIER';
        tokens.push({ type, value, line: startLine, column: startCol });
        continue;
      }

      // Numbers
      if (/[0-9]/.test(char)) {
        let value = '';
        while (/[0-9.]/.test(this.peek())) {
          value += this.advance();
        }
        tokens.push({ type: 'NUMBER', value, line: startLine, column: startCol });
        continue;
      }

      // Operators
      let matchedOp = '';
      for (const op of OPERATORS.sort((a, b) => b.length - a.length)) {
        if (this.input.startsWith(op, this.pos)) {
          matchedOp = op;
          break;
        }
      }

      if (matchedOp) {
        for (let i = 0; i < matchedOp.length; i++) this.advance();
        tokens.push({ type: 'OPERATOR', value: matchedOp, line: startLine, column: startCol });
        continue;
      }

      // Punctuation
      if (PUNCTUATION.includes(char)) {
        tokens.push({ type: 'PUNCTUATION', value: this.advance(), line: startLine, column: startCol });
        continue;
      }

      // Unknown
      tokens.push({ type: 'UNKNOWN', value: this.advance(), line: startLine, column: startCol });
    }

    return tokens;
  }
}
