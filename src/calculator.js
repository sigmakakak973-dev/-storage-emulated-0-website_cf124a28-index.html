class Parser {
  constructor(expression) {
    this.expression = expression;
    this.position = 0;
  }

  parse() {
    const value = this.parseExpression();
    this.skipWhitespace();

    if (this.position !== this.expression.length) {
      throw new Error("Ekspresi tidak valid.");
    }

    if (!Number.isFinite(value)) {
      throw new Error("Hasil perhitungan tidak valid.");
    }

    return value;
  }

  parseExpression() {
    let value = this.parseTerm();

    while (true) {
      if (this.consume("+")) {
        value += this.parseTerm();
      } else if (this.consume("-")) {
        value -= this.parseTerm();
      } else {
        return value;
      }
    }
  }

  parseTerm() {
    let value = this.parsePower();

    while (true) {
      if (this.consume("*")) {
        value *= this.parsePower();
      } else if (this.consume("/")) {
        const divisor = this.parsePower();

        if (divisor === 0) {
          throw new Error("Tidak bisa membagi dengan nol.");
        }

        value /= divisor;
      } else if (this.consume("%")) {
        const divisor = this.parsePower();

        if (divisor === 0) {
          throw new Error("Tidak bisa membagi dengan nol.");
        }

        value %= divisor;
      } else {
        return value;
      }
    }
  }

  parsePower() {
    const base = this.parseUnary();

    if (this.consume("^")) {
      return base ** this.parsePower();
    }

    return base;
  }

  parseUnary() {
    if (this.consume("+")) {
      return this.parseUnary();
    }

    if (this.consume("-")) {
      return -this.parseUnary();
    }

    return this.parsePrimary();
  }

  parsePrimary() {
    if (this.consume("(")) {
      const value = this.parseExpression();

      if (!this.consume(")")) {
        throw new Error("Tanda kurung tidak lengkap.");
      }

      return value;
    }

    this.skipWhitespace();
    const start = this.position;

    while (
      this.position < this.expression.length &&
      /[\d.]/.test(this.expression[this.position])
    ) {
      this.position += 1;
    }

    const token = this.expression.slice(start, this.position);

    if (!token || !/^(?:\d+\.?\d*|\.\d+)$/.test(token)) {
      throw new Error("Ekspresi tidak valid.");
    }

    return Number(token);
  }

  consume(character) {
    this.skipWhitespace();

    if (this.expression[this.position] !== character) {
      return false;
    }

    this.position += 1;
    return true;
  }

  skipWhitespace() {
    while (/\s/.test(this.expression[this.position] ?? "")) {
      this.position += 1;
    }
  }
}

export function calculateExpression(rawExpression) {
  const expression = String(rawExpression ?? "").trim();

  if (!expression || expression.length > 100) {
    throw new Error("Gunakan ekspresi matematika maksimal 100 karakter.");
  }

  if (!/^[\d+\-*/%^().\s]+$/.test(expression)) {
    throw new Error("Ekspresi hanya boleh berisi angka dan operator matematika.");
  }

  const result = new Parser(expression).parse();
  return Number(result.toFixed(10));
}
