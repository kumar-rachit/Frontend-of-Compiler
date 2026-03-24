import { Token, ParseNode, SymbolTableEntry } from '../../types';

export class Parser {
  private tokens: Token[];
  private pos: number = 0;
  private errors: string[] = [];
  private symbolTable: SymbolTableEntry[] = [];
  private tempCount: number = 0;
  private labelCount: number = 0;
  private tac: string[] = [];
  private currentScope: string = 'Global';

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token | null {
    return this.tokens[this.pos] || null;
  }

  private advance(): Token {
    return this.tokens[this.pos++];
  }

  private expect(type: string, value?: string): Token | null {
    const token = this.peek();
    if (!token) {
      this.errors.push(`Expected ${value || type} but reached end of input`);
      return null;
    }
    if (token.type !== type && (!value || token.value !== value)) {
      this.errors.push(`Expected ${value || type} but found ${token.value} at line ${token.line}`);
      return null;
    }
    return this.advance();
  }

  private nextTemp(): string {
    return `t${this.tempCount++}`;
  }

  private nextLabel(): string {
    return `L${this.labelCount++}`;
  }

  public parse(): { tree: ParseNode | null; errors: string[]; symbolTable: SymbolTableEntry[]; tac: string[] } {
    const root: ParseNode = { name: 'Program', children: [] };
    
    while (this.pos < this.tokens.length) {
      const token = this.peek();
      if (!token) break;

      if (token.type === 'PREPROCESSOR') {
        root.children?.push({ name: 'Preprocessor', value: this.advance().value });
      } else if (token.type === 'KEYWORD' && ['int', 'float', 'char', 'void'].includes(token.value)) {
        const declOrFunc = this.parseGlobalDeclarationOrFunction();
        if (declOrFunc) root.children?.push(declOrFunc);
      } else {
        this.errors.push(`Unexpected global token ${token.value} at line ${token.line}`);
        this.advance();
      }
    }

    return { tree: root, errors: this.errors, symbolTable: this.symbolTable, tac: this.tac };
  }

  private parseGlobalDeclarationOrFunction(): ParseNode | null {
    const typeToken = this.advance();
    const idToken = this.expect('IDENTIFIER');
    if (!idToken) return null;

    if (this.peek()?.value === '(') {
      return this.parseFunction(typeToken, idToken);
    } else {
      return this.parseDeclaration(typeToken, idToken);
    }
  }

  private parseFunction(typeToken: Token, idToken: Token): ParseNode | null {
    this.currentScope = idToken.value;
    this.symbolTable.push({
      name: idToken.value,
      type: typeToken.value,
      kind: 'function',
      scope: 'Global',
      line: idToken.line
    });

    const node: ParseNode = {
      name: 'FunctionDefinition',
      children: [
        { name: 'ReturnType', value: typeToken.value },
        { name: 'FunctionName', value: idToken.value }
      ]
    };

    this.expect('PUNCTUATION', '(');
    // Parse parameters (simplified)
    while (this.peek() && this.peek()?.value !== ')') {
      this.advance();
    }
    this.expect('PUNCTUATION', ')');

    this.tac.push(`${idToken.value}:`);
    const body = this.parseBlock();
    if (body) node.children?.push(body);

    this.currentScope = 'Global';
    return node;
  }

  private parseBlock(): ParseNode | null {
    this.expect('PUNCTUATION', '{');
    const node: ParseNode = { name: 'Block', children: [] };
    
    while (this.peek() && this.peek()?.value !== '}') {
      const stmt = this.parseStatement();
      if (stmt) node.children?.push(stmt);
    }

    this.expect('PUNCTUATION', '}');
    return node;
  }

  private parseStatement(): ParseNode | null {
    const token = this.peek();
    if (!token) return null;

    if (token.type === 'KEYWORD') {
      switch (token.value) {
        case 'int':
        case 'float':
        case 'char':
          return this.parseDeclaration(this.advance(), this.expect('IDENTIFIER')!);
        case 'if':
          return this.parseIf();
        case 'while':
          return this.parseWhile();
        case 'for':
          return this.parseFor();
        case 'return':
          return this.parseReturn();
        default:
          this.errors.push(`Unexpected keyword ${token.value}`);
          this.advance();
          return null;
      }
    } else if (token.type === 'IDENTIFIER') {
      // Check if it's a function call or assignment
      if (this.tokens[this.pos + 1]?.value === '(') {
        return this.parseFunctionCall();
      } else {
        return this.parseAssignment();
      }
    } else if (token.value === '{') {
      return this.parseBlock();
    }

    this.advance();
    return null;
  }

  private parseDeclaration(typeToken: Token, idToken: Token): ParseNode | null {
    if (!idToken) return null;

    let kind: 'variable' | 'array' = 'variable';
    let size: number | undefined;

    if (this.peek()?.value === '[') {
      this.advance();
      const sizeToken = this.expect('NUMBER');
      size = sizeToken ? parseInt(sizeToken.value) : 0;
      this.expect('PUNCTUATION', ']');
      kind = 'array';
    }

    this.symbolTable.push({
      name: idToken.value,
      type: typeToken.value,
      kind,
      size,
      scope: this.currentScope,
      line: idToken.line,
      value: 'Uninitialized'
    });

    const node: ParseNode = {
      name: kind === 'array' ? 'ArrayDeclaration' : 'VariableDeclaration',
      children: [
        { name: 'Type', value: typeToken.value },
        { name: 'ID', value: idToken.value }
      ]
    };

    if (this.peek()?.value === '=') {
      this.advance();
      const expr = this.parseExpression();
      if (expr) {
        node.children?.push({ name: 'Init', children: [expr] });
        this.tac.push(`${idToken.value} = ${expr.value || 'expr'}`);
        const entry = this.symbolTable.find(e => e.name === idToken.value && e.scope === this.currentScope);
        if (entry) entry.value = 'Initialized';
      }
    }

    this.expect('PUNCTUATION', ';');
    return node;
  }

  private parseAssignment(): ParseNode | null {
    const idToken = this.advance();
    let idStr = idToken.value;

    if (this.peek()?.value === '[') {
      this.advance();
      const indexExpr = this.parseExpression();
      this.expect('PUNCTUATION', ']');
      idStr = `${idToken.value}[${indexExpr?.value || '0'}]`;
    }

    this.expect('OPERATOR', '=');
    const expr = this.parseExpression();
    this.expect('PUNCTUATION', ';');

    if (expr) {
      this.tac.push(`${idStr} = ${expr.value}`);
    }

    return {
      name: 'Assignment',
      children: [{ name: 'Target', value: idStr }, expr!]
    };
  }

  private parseIf(): ParseNode | null {
    this.advance(); // if
    this.expect('PUNCTUATION', '(');
    const cond = this.parseExpression();
    this.expect('PUNCTUATION', ')');

    const labelElse = this.nextLabel();
    const labelEnd = this.nextLabel();

    this.tac.push(`ifFalse ${cond?.value} goto ${labelElse}`);
    
    const thenBlock = this.parseStatement();
    this.tac.push(`goto ${labelEnd}`);
    this.tac.push(`${labelElse}:`);

    let elseBlock = null;
    if (this.peek()?.value === 'else') {
      this.advance();
      elseBlock = this.parseStatement();
    }
    this.tac.push(`${labelEnd}:`);

    return {
      name: 'IfStatement',
      children: [cond!, thenBlock!, elseBlock!].filter(Boolean)
    };
  }

  private parseWhile(): ParseNode | null {
    this.advance(); // while
    const labelStart = this.nextLabel();
    const labelEnd = this.nextLabel();

    this.tac.push(`${labelStart}:`);
    this.expect('PUNCTUATION', '(');
    const cond = this.parseExpression();
    this.expect('PUNCTUATION', ')');

    this.tac.push(`ifFalse ${cond?.value} goto ${labelEnd}`);
    const body = this.parseStatement();
    this.tac.push(`goto ${labelStart}`);
    this.tac.push(`${labelEnd}:`);

    return {
      name: 'WhileStatement',
      children: [cond!, body!]
    };
  }

  private parseFor(): ParseNode | null {
    this.advance(); // for
    this.expect('PUNCTUATION', '(');
    const init = this.parseStatement(); // Includes semicolon
    const cond = this.parseExpression();
    this.expect('PUNCTUATION', ';');
    const step = this.parseAssignmentFor(); // Custom to avoid semicolon
    this.expect('PUNCTUATION', ')');

    const labelStart = this.nextLabel();
    const labelEnd = this.nextLabel();

    this.tac.push(`${labelStart}:`);
    this.tac.push(`ifFalse ${cond?.value} goto ${labelEnd}`);
    const body = this.parseStatement();
    // Step happens after body
    if (step) this.tac.push(step.tacLine!);
    this.tac.push(`goto ${labelStart}`);
    this.tac.push(`${labelEnd}:`);

    return {
      name: 'ForStatement',
      children: [init!, cond!, step!, body!]
    };
  }

  private parseAssignmentFor(): ParseNode & { tacLine?: string } | null {
    const idToken = this.expect('IDENTIFIER');
    if (!idToken) return null;
    this.expect('OPERATOR', '=');
    const expr = this.parseExpression();
    const tacLine = `${idToken.value} = ${expr?.value}`;
    return { name: 'Assignment', value: idToken.value, children: [expr!], tacLine };
  }

  private parseReturn(): ParseNode | null {
    this.advance(); // return
    const expr = this.parseExpression();
    this.expect('PUNCTUATION', ';');
    this.tac.push(`return ${expr?.value || ''}`);
    return { name: 'Return', children: [expr!] };
  }

  private parseFunctionCall(): ParseNode | null {
    const idToken = this.advance();
    this.expect('PUNCTUATION', '(');
    const args: ParseNode[] = [];
    while (this.peek() && this.peek()?.value !== ')') {
      const arg = this.parseExpression();
      if (arg) args.push(arg);
      if (this.peek()?.value === ',') this.advance();
    }
    this.expect('PUNCTUATION', ')');
    this.expect('PUNCTUATION', ';');

    this.tac.push(`call ${idToken.value}, ${args.length}`);

    return { name: 'FunctionCall', value: idToken.value, children: args };
  }

  private parseExpression(): ParseNode | null {
    return this.parseRelational();
  }

  private parseRelational(): ParseNode | null {
    let left = this.parseArithmetic();
    if (!left) return null;

    const relOps = ['==', '!=', '<', '>', '<=', '>='];
    while (this.peek() && relOps.includes(this.peek()!.value)) {
      const op = this.advance();
      const right = this.parseArithmetic();
      if (right) {
        const temp = this.nextTemp();
        this.tac.push(`${temp} = ${left.value || 'val'} ${op.value} ${right.value || 'val'}`);
        left = {
          name: 'RelationalExpr',
          value: temp,
          children: [left, { name: 'Op', value: op.value }, right]
        };
      }
    }
    return left;
  }

  private parseArithmetic(): ParseNode | null {
    let left = this.parseTerm();
    if (!left) return null;

    while (this.peek() && ['+', '-'].includes(this.peek()!.value)) {
      const op = this.advance();
      const right = this.parseTerm();
      if (right) {
        const temp = this.nextTemp();
        this.tac.push(`${temp} = ${left.value || 'val'} ${op.value} ${right.value || 'val'}`);
        left = {
          name: 'ArithmeticExpr',
          value: temp,
          children: [left, { name: 'Op', value: op.value }, right]
        };
      }
    }
    return left;
  }

  private parseTerm(): ParseNode | null {
    let left = this.parseFactor();
    if (!left) return null;

    while (this.peek() && ['*', '/'].includes(this.peek()!.value)) {
      const op = this.advance();
      const right = this.parseFactor();
      if (right) {
        const temp = this.nextTemp();
        this.tac.push(`${temp} = ${left.value || 'val'} ${op.value} ${right.value || 'val'}`);
        left = {
          name: 'Term',
          value: temp,
          children: [left, { name: 'Op', value: op.value }, right]
        };
      }
    }
    return left;
  }

  private parseFactor(): ParseNode | null {
    const token = this.peek();
    if (!token) return null;

    if (token.type === 'NUMBER') {
      return { name: 'Number', value: this.advance().value };
    } else if (token.type === 'IDENTIFIER') {
      const id = this.advance();
      if (this.peek()?.value === '[') {
        this.advance();
        const index = this.parseExpression();
        this.expect('PUNCTUATION', ']');
        const temp = this.nextTemp();
        this.tac.push(`${temp} = ${id.value}[${index?.value}]`);
        return { name: 'ArrayAccess', value: temp, children: [{ name: 'ID', value: id.value }, index!] };
      }
      return { name: 'Identifier', value: id.value };
    } else if (token.value === '(') {
      this.advance();
      const expr = this.parseExpression();
      this.expect('PUNCTUATION', ')');
      return expr;
    }
    return null;
  }
}
