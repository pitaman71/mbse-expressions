/**
 * Text of the C dialect: `ToText(expression)` is a term of C (or anything `Terms.term` reads one from) as C source, as
 * mbse-programs' printer writes it (`mbse:mbse-programs/python3/mbse/Programs/Ccpp/_Printer.py`): every kind of the C
 * family, its type names and the other helpers it holds, parentheses written in the term printed, and those C's
 * precedence needs added (and around a template argument that holds `>`). `text(expression, dialect)` writes a term of
 * any dialect of the C family, `Cpp`'s, `C Types`', `Cpp Types`' and `C Preprocessor`'s too, with the same precedence,
 * C++'s being C's and its own: the family's one printer, which its dialects' `Text` modules write through.
 *
 * A literal is written in its spelling where it has one (`text`), else in its value's default spelling, with what it
 * encodes: its prefix, its base and its suffix (`5u`, `0x1fu`, `1.5f`, `u8"s"`), a character as its code's character
 * (`'a'`), a string with C's escapes, a raw string between its delimiter's parentheses, and a float that has no literal
 * as `INFINITY` or `NAN`; a user-defined literal, its literal or its adjacent strings, then its suffix (`"a" "b"_s`). A
 * structured binding is written `[a, b]`, and C++20's conditional `explicit` `explicit(condition)`. An identifier's asm
 * label, GNU's, is written after the whole declarator that holds it, before the GNU attributes that end it, where GCC
 * reads it (`f(void) asm("f2")`, `*p asm("p") __attribute__((unused))`). What a term holds of mbse-programs' grammar,
 * which the family does not read, is written by its `Printer`'s methods, which mbse-programs' printer overrides to
 * write it: a lambda's or a statement expression's compound statement, its `block`, by `statements`, `{}`; a struct's,
 * a union's or a class's member declarations, its `members`, by `members`, `{}`, where its `body` says one is written;
 * and a conditional directive's group, its `group`, by `group`, nothing, so that the directive is written with its
 * items alone. An enumeration's body, its data, is written as mbse-programs writes it, its enumerators, directives,
 * pragmas (`_Pragma("...")`) and comments each on lines of its own, one level deeper, an enumerator followed by a comma
 * but the last, unless it has a trailing comma, and a trailing comment ending the line before it. A directive starts
 * its line, a conditional one each of its branches (`#if`, `#ifdef`, `#elif`, `#elifdef`, `#else`) on a line of its
 * own, its items and its group on the lines between, and `#endif`. Invalid syntax is written as written
 * (`Terms.invalidText`), refused by the name of the dialect that owns it (`Terms.Dialect.owner`).
 * Reading C (`FromText`) is mbse-programs' (mbse-basis [CAP-226: complete expression dialects](mbse:mbse-basis/docs/capabilities/CAP-226.md#decided), "The model and printers here, the parsers mbse-programs'").
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Errors, Repr } from "@mbse/schemas/Framework";

import * as F from "../../Framework/Terms.js";
import * as E from "./Expressions.js";

const { repr } = Repr;
const { ValueError } = Errors;

/** Precedence, loosest first, as mbse-programs' printer numbers it: an operand is parenthesized when its precedence is
 * below what its place needs; the binary operators' are between, by `BINARY`. */
export const [COMMA, ASSIGNMENT, CONDITIONAL, UNARY, POSTFIX, PRIMARY] = [0, 1, 2, 15, 16, 17];

const BINARY: Readonly<Record<string, number>> = {
  ",": COMMA, "||": 3, "&&": 4, "|": 5, "^": 6, "&": 7, "==": 8, "!=": 8, "<": 9, ">": 9, "<=": 9, ">=": 9, "<=>": 10,
  "<<": 11, ">>": 11, "+": 12, "-": 12, "*": 13, "/": 13, "%": 13, ".*": 14, "->*": 14,
};

const PRECEDENCE: Readonly<Record<string, number>> = {
  assignmentexpression: ASSIGNMENT, throwexpression: ASSIGNMENT, yieldexpression: ASSIGNMENT,
  conditionalexpression: CONDITIONAL, unaryexpression: UNARY, castexpression: UNARY, sizeofexpression: UNARY,
  alignofexpression: UNARY, newexpression: UNARY, deleteexpression: UNARY, awaitexpression: UNARY,
  noexceptexpression: UNARY, extensionexpression: UNARY, labeladdressexpression: UNARY, sizeofpackexpression: UNARY,
  callexpression: POSTFIX,
  subscriptexpression: POSTFIX, memberexpression: POSTFIX, postfixexpression: POSTFIX, namedcastexpression: POSTFIX,
  typeidexpression: POSTFIX, functionalcastexpression: POSTFIX, compoundliteralexpression: POSTFIX,
  packexpansion: POSTFIX,
};

const ESCAPES: Readonly<Record<string, string>> = { "\\": "\\\\", "\n": "\\n", "\t": "\\t", "\r": "\\r", "\0": "\\0" };

const MACROS: Readonly<Record<string, string>> = { nan: "NAN", inf: "INFINITY", "-inf": "-INFINITY" };

const PREFIXES: ReadonlyMap<bigint, [string, number]> = new Map([[16n, ["0x", 16]], [8n, ["0", 8]], [2n, ["0b", 2]]]);

/** A level of indentation, as mbse-programs writes an enumeration's items. */
const INDENT = "    ";

/** Characters between quotes, with C's escapes: a backslash, the quote, a newline, a tab, a carriage return, a null. */
function quoted(value: string, quote: string): string {
  return quote + [...value].map((c) => ESCAPES[c] ?? (c === quote ? "\\" + c : c)).join("") + quote;
}

/** A number as C writes it: an int's digits in its base; a float's shortest text, with a point or an exponent. */
function numberText(value: bigint | number, base: unknown): string {
  if (typeof value === "bigint") {
    const prefix = PREFIXES.get(base as bigint);
    if (prefix === undefined) return value.toString();
    const digits = (value < 0n ? -value : value).toString(prefix[1]);
    return (value < 0n ? "-" : "") + prefix[0] + (digits === "0" && prefix[1] === 8 ? "" : digits);
  }
  return repr(value); // a float's shortest text, with a point or an exponent
}

/** A literal's default spelling, of its value and what it encodes. */
function literalText(attributes: ReadonlyMap<string, any>): string {
  const [value, prefix] = [attributes.get("value"), attributes.get("prefix") ?? ""];
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") {
    if (attributes.get("raw")) {
      const delimiter = attributes.get("delimiter") ?? "";
      return `${prefix}R"${delimiter}(${value})${delimiter}"`;
    }
    return prefix + quoted(value, '"');
  }
  if (typeof value === "bigint" && attributes.get("quote") === "'") return prefix
    + quoted(String.fromCodePoint(Number(value)), "'");
  if (typeof value === "number" && !Number.isFinite(value)) return MACROS[repr(value)] as string;
  return numberText(value, attributes.get("base")) + (attributes.get("suffix") ?? "");
}

type Held = F.Node | readonly F.Node[] | undefined;

function nodes(value: Held): readonly F.Node[] {
  return value === undefined ? [] : value as readonly F.Node[];
}

function one(value: Held): F.Node | undefined {
  return value as F.Node | undefined;
}

/** The identifier's declarator a declarator holds, within its pointers, arrays, functions and parentheses: undefined,
 * if it is abstract. */
function named(declarator: F.Node | undefined): F.Node | undefined {
  while (declarator !== undefined && declarator.kind !== "iddeclarator") {
    declarator = one(declarator.helpers.get("declarator"));
  }
  return declarator;
}

/** The GNU attributes that end a declarator, which GCC writes after an asm label: the last of the attributes of the
 * declarator written last, within its pointers, references and packs (an identifier's, an array's, a function's
 * without a trailing return type), that are GNU's; none where it ends with a parenthesis or a type. */
function trailingGnu(declarator: F.Node): readonly F.Node[] {
  while (["pointerdeclarator", "referencedeclarator", "packdeclarator"].includes(declarator.kind)) {
    declarator = one(declarator.helpers.get("declarator")) as F.Node;
  }
  if (declarator.kind === "parenthesizeddeclarator" || (declarator.subterms.get("trailing_return") ?? null) !== null) {
    return [];
  }
  const attributes = nodes(declarator.helpers.get("attributes"));
  let count = 0;
  while (count < attributes.length && attributes[attributes.length - 1 - count]!.kind === "gnuattributespecifier") {
    count++;
  }
  return attributes.slice(attributes.length - count);
}

/** Whether a declarator declares no name. */
function abstract(declarator: F.Node | undefined): boolean {
  return named(declarator) === undefined;
}

/** Specifiers and a declarator: separated by a space, unless the declarator is abstract and starts with a pointer,
 * reference, bracket or parenthesis. */
function declaredText(specifiers: string, declarator: string, isAbstract: boolean): string {
  if (specifiers === "" || declarator === "") return specifiers + declarator;
  if (declarator.startsWith("...")) return specifiers + "..." + (declarator.length > 3 ? " " + declarator.slice(3)
    : "");
  if (isAbstract && "*&[(".includes(declarator[0] as string)) return specifiers + declarator;
  return `${specifiers} ${declarator}`;
}

type Text = (printer: Printer, node: F.Node) => string;

/** Writes a term's source from its `Node`, a term of `dialect`, a dialect of the C family: its kind as C and C++ write
 * it, its type names and other helpers nested; what it holds of mbse-programs' grammar by `statements`, `members` and
 * `group`, which a printer of that grammar overrides. */
export class Printer {
  depth = 0; // the depth of the enumeration being written
  readonly owners = new Map<F.Node, F.Dialect>(); // each node of invalid syntax read, and the dialect that owns it

  constructor(readonly dialect: F.Dialect) {}

  /** A term's `Node`, read through the dialect (which refuses another dialect's term), or a `Node` as it is. */
  node(value: any): F.Node {
    if (value instanceof F.Node) return value;
    const [tag, record] = this.dialect.kind(value);
    const node = F.node(tag, record);
    // its owner, whose name its refusal gives (`Terms.Dialect.owner`)
    if (F.INVALID_KINDS.has(tag)) this.owners.set(node, this.dialect.owner(value));
    return node;
  }

  /** Invalid syntax, as written, by the dialect that owns it; within a helper, which holds no term, by the dialect
   * printing it. */
  invalid(node: F.Node): string {
    return F.invalidText(this.owners.get(node) ?? this.dialect, node.kind, node.attributes);
  }

  precedence(node: F.Node, written: string): number {
    if (node.kind === E.BINARYEXPRESSION) return BINARY[node.attributes.get("operator")] as number;
    // a negative value's sign binds as a unary operator does
    if (node.kind === E.LITERAL && written.startsWith("-")) return UNARY;
    return PRECEDENCE[node.kind] ?? PRIMARY;
  }

  /** A term where an expression of at least `needed` precedence is needed, parenthesized if it binds less. */
  expression(value: any, needed: number): string {
    const node = this.node(value);
    const written = this.text(node);
    return this.precedence(node, written) < needed ? `(${written})` : written;
  }

  /** A term that may be a type name (`sizeof(int)`, a template's argument): a type as written, else an expression. */
  operand(value: any, needed: number): string {
    const node = this.node(value);
    return node.kind === E.TYPEID ? this.text(node) : this.expression(node, needed);
  }

  text(node: F.Node): string {
    return (TEXTS[node.kind] as Text)(this, node);
  }

  /** A subterm, as written: a type name where the subterm is a type. */
  term(value: any): string {
    return this.text(this.node(value));
  }

  /** A node's name, by its property: a `Name`, or an identifier, a helper. */
  name(node: F.Node, property: string): string {
    return this.text(one(node.helpers.get(property)) as F.Node);
  }

  /** Arguments: expressions or type names, separated by commas. */
  list(values: readonly any[]): string {
    return values.map((value) => this.operand(value, ASSIGNMENT)).join(", ");
  }

  /** A requires clause: primary expressions joined by `&&` and `||`. */
  constraint(value: any, needed: number = BINARY["||"] as number): string {
    const node = this.node(value);
    const operator = node.attributes.get("operator");
    if (node.kind === E.BINARYEXPRESSION && (operator === "&&" || operator === "||")) {
      const level = BINARY[operator] as number;
      const [left, right] = [this.constraint(node.subterms.get("left"), level),
        this.constraint(node.subterms.get("right"), level + 1)];
      const written = `${left} ${operator} ${right}`;
      return level < needed ? `(${written})` : written;
    }
    return this.expression(node, PRIMARY);
  }

  /** Template arguments, parenthesized where a `>` would end the list. */
  templateArguments(values: readonly any[]): string {
    const written = values.map((value) => {
      const node = this.node(value);
      if (node.kind === E.TYPEID) return this.text(node);
      const text = this.expression(node, CONDITIONAL);
      const holds = this.precedence(node, text) <= (BINARY[">"] as number) && text.includes(">");
      return holds && !text.startsWith("(") ? `(${text})` : text;
    });
    return "<" + written.join(", ") + ">";
  }

  keywordCall(keyword: string, operand: any): string {
    const node = this.node(operand);
    return `${keyword}(${node.kind === E.TYPEID ? this.text(node) : this.expression(node, COMMA)})`;
  }

  attributesAfter(node: F.Node): string {
    return nodes(node.helpers.get("attributes")).map((a) => " " + this.text(a)).join("");
  }

  initializer(node: F.Node): string {
    if (node.kind === "equalinitializer") return " = " + this.expression(node.subterms.get("value"), ASSIGNMENT);
    if (node.kind === "parenthesizedinitializer") return "(" + this.list(node.many) + ")";
    return this.text(node);
  }

  // Expressions

  literal(node: F.Node): string {
    if (node.attributes.has("text")) return node.attributes.get("text");
    if (!node.attributes.has("value")) throw new ValueError(`${this.dialect.name()} literal has no value to print`);
    return literalText(node.attributes);
  }

  unary(node: F.Node): string {
    const [operand, operator] = [this.expression(node.subterms.get("operand"), UNARY),
        node.attributes.get("operator") as string];
    const first = operand.slice(0, 1);
    const space = ["+", "-", "&", "*"].includes(first) && first === operator.slice(-1) ? " " : "";
    return operator + space + operand; // `- -x`, not the decrement `--x`
  }

  binary(node: F.Node): string {
    const operator = node.attributes.get("operator") as string;
    const level = BINARY[operator] as number;
    const [left, right] = [this.expression(node.subterms.get("left"), level), this.expression(node.subterms.get("right"),
        level + 1)];
    if (operator === ".*" || operator === "->*") return left + operator + right;
    return operator === "," ? `${left}, ${right}` : `${left} ${operator} ${right}`;
  }

  assignment(node: F.Node): string {
    return `${this.expression(node.subterms.get("left"), BINARY["||"] as number)} ${node.attributes.get("operator")} `
      + this.expression(node.subterms.get("right"), ASSIGNMENT);
  }

  conditional(node: F.Node): string {
    const condition = this.expression(node.subterms.get("condition"), BINARY["||"] as number);
    const alternative = this.expression(node.subterms.get("alternative"), ASSIGNMENT);
    if (node.subterms.get("consequence") === null) return `${condition} ?: ${alternative}`; // GNU's
    return `${condition} ? ${this.expression(node.subterms.get("consequence"), COMMA)} : ${alternative}`;
  }

  call(node: F.Node): string {
    return this.expression(node.subterms.get("function"), POSTFIX) + "(" + this.list(node.many) + ")";
  }

  subscript(node: F.Node): string {
    const indices = node.many.map((index) => this.expression(index, ASSIGNMENT)).join(", ");
    return `${this.expression(node.subterms.get("object"), POSTFIX)}[${indices}]`;
  }

  member(node: F.Node): string {
    return this.expression(node.subterms.get("object"), POSTFIX) + node.attributes.get("operator")
      + (node.attributes.get("template_keyword") ? "template " : "") + this.name(node, "member");
  }

  postfix(node: F.Node): string {
    return this.expression(node.subterms.get("operand"), POSTFIX) + node.attributes.get("operator");
  }

  sizeof(node: F.Node): string {
    const operand = this.node(node.subterms.get("operand"));
    if (operand.kind === E.TYPEID) return `sizeof(${this.text(operand)})`;
    const written = this.expression(operand, UNARY);
    return "sizeof" + (written.startsWith("(") ? "" : " ") + written;
  }

  cast(node: F.Node): string {
    return `(${this.term(node.subterms.get("type"))})${this.expression(node.subterms.get("operand"), UNARY)}`;
  }

  initializerList(node: F.Node): string {
    const items = node.many.map((item) => this.expression(item, ASSIGNMENT)).join(", ");
    return "{" + items + (node.attributes.get("trailing_comma") ? "," : "") + "}";
  }

  designated(node: F.Node): string {
    return nodes(node.helpers.get("designators")).map((d) => this.text(d)).join("")
      + this.initializer(one(node.helpers.get("initializer")) as F.Node);
  }

  designator(node: F.Node): string {
    if (node.kind === "fielddesignator") return "." + this.name(node, "name");
    const last = node.subterms.get("last");
    const range = last !== null ? ` ... ${this.expression(last, CONDITIONAL)}` : "";
    return `[${this.expression(node.subterms.get("index"), CONDITIONAL)}${range}]`;
  }

  generic(node: F.Node): string {
    const associations: string[] = []; // each association's type, absent for `default`, and value, a pair of terms
    for (let i = 0; i < node.many.length; i += 2) {
      const type = node.many[i];
      associations.push((type !== null ? this.term(type) : "default") + ": " + this.expression(node.many[i + 1],
        ASSIGNMENT));
    }
    return `_Generic(${[this.operand(node.subterms.get("controlling"), ASSIGNMENT), ...associations].join(", ")})`;
  }

  newText(node: F.Node): string {
    let written = (node.attributes.get("global_scope") ? "::" : "") + "new ";
    if (node.many.length > 0) written += "(" + this.list(node.many) + ") ";
    const type = this.term(node.subterms.get("type"));
    written += node.attributes.get("parenthesized_type") ? `(${type})` : type;
    return written + (node.helpers.has("initializer") ? this.initializer(one(node.helpers.get("initializer")) as F.Node)
      : "");
  }

  deleteText(node: F.Node): string {
    return (node.attributes.get("global_scope") ? "::" : "") + "delete" + (node.attributes.get("array") ? "[]" : "")
      + " "
      + this.expression(node.subterms.get("operand"), UNARY);
  }

  fold(node: F.Node): string {
    const [operator, left, right] = [node.attributes.get("operator"), node.subterms.get("left"), node.subterms.get("right")];
    const writtenLeft = left !== null ? this.expression(left, UNARY) + ` ${operator} ` : "";
    const writtenRight = right !== null ? ` ${operator} ` + this.expression(right, UNARY) : "";
    return `(${writtenLeft}...${writtenRight})`;
  }

  lambda(node: F.Node): string {
    let written = "[" + nodes(node.helpers.get("captures")).map((c) => this.text(c)).join(", ") + "]";
    const parameters = nodes(node.helpers.get("template_parameters"));
    if (parameters.length > 0) written += "<" + parameters.map((p) => this.text(p)).join(", ") + ">";
    const requires = node.subterms.get("template_requires");
    if (requires !== null) written += " requires " + this.constraint(requires);
    written += this.attributesAfter(node);
    // without a declarator, the lambda has no parameter list: `[] { ... }`
    if (node.helpers.has("declarator")) written += (requires !== null ? " " : "")
      + this.text(one(node.helpers.get("declarator")) as F.Node);
    return written + " " + this.statements(node);
  }

  lambdaDeclarator(node: F.Node): string {
    let written = "(" + nodes(node.helpers.get("parameters")).map((p) => this.text(p)).join(", ") + ")";
    written += nodes(node.helpers.get("specifiers")).map((s) => " " + s.attributes.get("keyword")).join("");
    if (node.helpers.has("exception")) written += " " + this.text(one(node.helpers.get("exception")) as F.Node);
    written += this.attributesAfter(node);
    if (node.subterms.get("trailing_return") !== null) written += " -> " + this.term(node.subterms.get("trailing_return"));
    if (node.subterms.get("requires") !== null) written += " requires " + this.constraint(node.subterms.get("requires"));
    return written;
  }

  capture(node: F.Node): string {
    const attributes = node.attributes;
    if (node.kind === "defaultcapture") return attributes.get("mode");
    if (node.kind === "thiscapture") return attributes.get("copy") ? "*this" : "this";
    const reference = attributes.get("by_reference") ? "&" : "";
    if (node.kind === "simplecapture") {
      return reference + this.name(node, "name") + (attributes.get("pack") ? "..." : "");
    }
    return reference + (attributes.get("pack") ? "..." : "") + this.name(node, "name")
      + this.initializer(one(node.helpers.get("initializer")) as F.Node);
  }

  requires_expression(node: F.Node): string {
    let written = "requires ";
    const parameters = nodes(node.helpers.get("parameters"));
    if (parameters.length > 0) written += "(" + parameters.map((p) => this.text(p)).join(", ") + ") ";
    const requirements = nodes(node.helpers.get("requirements"));
    if (requirements.length === 0) return written + "{}";
    return written + "{ " + requirements.map((r) => this.text(r)).join(" ") + " }";
  }

  requirement(node: F.Node): string {
    if (node.kind === "simplerequirement") return this.expression(node.subterms.get("expression"), COMMA) + ";";
    if (node.kind === "typerequirement") return `typename ${this.text(one(node.helpers.get("name")) as F.Node)};`;
    if (node.kind === "nestedrequirement") return `requires ${this.constraint(node.subterms.get("constraint"))};`;
    let written = "{ " + this.expression(node.subterms.get("expression"), COMMA) + " }";
    if (node.attributes.get("noexcept")) written += " noexcept";
    if (node.helpers.has("return_type")) written += " -> " + this.text(one(node.helpers.get("return_type")) as F.Node);
    return written + ";";
  }

  packExpansion(node: F.Node): string {
    const pattern = this.node(node.subterms.get("pattern"));
    return (pattern.kind === E.TYPEID ? this.text(pattern) : this.expression(pattern, POSTFIX)) + "...";
  }

  // What a term holds of mbse-programs' grammar, which the family does not read: each written by its own method

  /** The compound statement a lambda's or a statement expression's `Node` holds, its `block`, mbse-programs' grammar:
   * `{}`. A printer of that grammar overrides it to write the statements. */
  statements(_node: F.Node): string {
    return "{}";
  }

  /** The member declarations a struct's, a union's or a class's specifier holds, its `members`, mbse-programs' grammar,
   * written where its `body` says it has one: `{}`. A printer of that grammar overrides it to write them. */
  members(_node: F.Node): string {
    return "{}";
  }

  /** The lines a conditional directive's branch governs between statements or declarations, its `group`, mbse-programs'
   * grammar, written on the lines after its items: none, `""`, so that the branch is written with its items alone. A
   * printer of that grammar overrides it to write them, each line as it is to stand. */
  group(_node: F.Node): string {
    return "";
  }

  // Names

  nameText(node: F.Node): string {
    const { attributes, kind } = node;
    if (kind === "identifier") return attributes.get("spelling");
    if (kind === "operatorname") {
      const operator = attributes.get("operator") as string;
      return "operator" + (/[A-Za-z]/.test(operator[0] as string) ? " " : "") + operator;
    }
    if (kind === "conversionname") return "operator " + this.term(node.subterms.get("type"));
    if (kind === "literaloperatorname") return `operator""${attributes.get("suffix")}`;
    if (kind === "destructorname") return "~" + this.text(one(node.helpers.get("type")) as F.Node);
    if (kind === "templateid") {
      return (attributes.get("template_keyword") ? "template " : "")
        + this.text(one(node.helpers.get("name")) as F.Node)
        + this.templateArguments(node.many);
    }
    return (attributes.get("global_scope") ? "::" : "")
      + nodes(node.helpers.get("qualifiers")).map((q) => this.text(q) + "::").join("")
      + this.text(one(node.helpers.get("name")) as F.Node);
  }

  // Specifiers

  specifier(node: F.Node): string {
    const kind = node.kind;
    if (kind === "namedtypespecifier") return this.name(node, "name");
    if (kind === "typenamespecifier") return "typename " + this.text(one(node.helpers.get("name")) as F.Node);
    if (kind === "decltypespecifier") return `decltype(${this.expression(node.subterms.get("expression"), COMMA)})`;
    if (kind === "placeholdertypespecifier") {
      const constraint = node.helpers.has("constraint") ? this.text(one(node.helpers.get("constraint")) as F.Node) + " "
        : "";
      return constraint + (node.attributes.get("decltype") ? "decltype(auto)" : "auto");
    }
    if (kind === "typeofspecifier") return this.keywordCall(node.attributes.get("keyword"), node.subterms.get("operand"));
    if (kind === "explicitspecifier") {
      const condition = node.subterms.get("condition");
      return "explicit" + (condition !== null ? `(${this.expression(condition, COMMA)})` : "");
    }
    if (kind === "atomictypespecifier") return `_Atomic(${this.term(node.subterms.get("type"))})`;
    return `_BitInt(${this.expression(node.subterms.get("width"), ASSIGNMENT)})`;
  }

  classText(node: F.Node): string {
    const attributes = node.attributes;
    let written = attributes.get("key") + this.attributesAfter(node);
    if (node.helpers.has("name")) written += " " + this.name(node, "name");
    if (attributes.get("final")) written += " final";
    const bases = nodes(node.helpers.get("bases"));
    if (bases.length > 0) written += " : " + bases.map((b) => this.text(b)).join(", ");
    return written + (attributes.get("body") ? " " + this.members(node) : "");
  }

  base(node: F.Node): string {
    const attributes = node.attributes;
    const parts = node.helpers.has("attributes") ? [nodes(node.helpers.get("attributes")).map((a) => this.text(a))
        .join(" ")] : [];
    if (attributes.get("virtual")) parts.push("virtual");
    if (attributes.has("access")) parts.push(attributes.get("access"));
    return [...parts,
        this.text(one(node.helpers.get("type")) as F.Node) + (attributes.get("pack") ? "..." : "")].join(" ");
  }

  enumText(node: F.Node): string {
    let written = node.attributes.get("key") + this.attributesAfter(node);
    if (node.helpers.has("name")) written += " " + this.name(node, "name");
    if (node.subterms.get("base") !== null) written += " : " + this.term(node.subterms.get("base"));
    return written + (node.attributes.get("body") ? " " + this.enumerators(node) : "");
  }

  /** An enumeration's body, `{ enumerators }`, as mbse-programs writes it: each enumerator, directive or comment on lines
   * of its own, one level deeper, each enumerator but its last followed by a comma, and its last too where it has a
   * trailing comma (`trailing_comma`). */
  enumerators(node: F.Node): string {
    const items = node.many.map((item) => this.node(item));
    if (items.length === 0) return "{}";
    let last = -1;
    items.forEach((item, i) => { if (item.kind === "enumerator") last = i; });
    const depth = this.depth + 1;
    const render = (i: number, item: F.Node): string => {
      const written = this.item(item, depth, true);
      return i === last && !node.attributes.get("trailing_comma") ? written.slice(0, -1) : written;
    };
    return "{\n" + this.lines(items, render).join("\n") + "\n" + INDENT.repeat(this.depth) + "}";
  }

  // Items: an enumeration's enumerators, and the directives and comments among them, each on lines of its own

  /** An item, starting with its indentation (a directive, at its line's start); among `enumerators`, an enumerator ends
   * with a comma. */
  item(node: F.Node, depth: number, enumerators: boolean): string {
    if (node.kind === "comment" || node.kind === "pragmaexpression" || F.INVALID_KINDS.has(node.kind)) {
      // a comment, a pragma, or invalid syntax as written
      return INDENT.repeat(depth) + this.text(node);
    }
    if (node.kind !== "enumerator") return this.directive(node, depth, enumerators);
    const outer = this.depth;
    this.depth = depth;
    try {
      return INDENT.repeat(depth) + this.enumerator(node) + (enumerators ? "," : "");
    } finally {
      this.depth = outer;
    }
  }

  /** Each item rendered on lines of its own, but a trailing comment, which ends the line before it. */
  lines(items: readonly F.Node[], render: (i: number, item: F.Node) => string): string[] {
    const out: string[] = [];
    items.forEach((item, i) => {
      if (item.kind === "comment" && item.attributes.get("trailing") && out.length > 0) {
        out[out.length - 1] += " " + this.comment(item);
      } else out.push(render(i, item));
    });
    return out;
  }

  enumerator(node: F.Node): string {
    const written = this.name(node, "name") + this.attributesAfter(node);
    const value = node.subterms.get("value");
    return written + (value !== null ? ` = ${this.expression(value, CONDITIONAL)}` : "");
  }

  comment(node: F.Node): string {
    const text = node.attributes.get("text") ?? "";
    return node.attributes.get("block") ? `/*${text}*/` : `//${text}`;
  }

  // Directives, as mbse-programs writes them: each starting its line, a conditional one's items and group on the lines
  // between

  /** An include's or a `__has_include`'s header: `<path>` where `system`, `"path"`, or a macro. */
  header(node: F.Node): string {
    const [macro, attributes] = [node.subterms.get("macro"), node.attributes];
    if (macro !== null) return this.expression(macro, COMMA);
    if (!attributes.has("path")) {
      throw new ValueError(`${this.dialect.name()} ${node.kind} has no path or macro to print`);
    }
    return attributes.get("system") ? `<${attributes.get("path")}>` : `"${attributes.get("path")}"`;
  }

  directive(node: F.Node, depth: number, enumerators: boolean): string {
    const { kind, attributes } = node;
    if (kind === "includedirective") return `#${attributes.get("directive") ?? "include"} ${this.header(node)}`;
    if (kind === "definedirective") {
      let head = "#define " + this.name(node, "name");
      if (attributes.get("function_like")) {
        const names = nodes(node.helpers.get("parameters")).map((p) => this.text(p));
        head += "(" + [...names, ...(attributes.get("variadic") ? ["..."] : [])].join(", ") + ")";
      }
      return head + (attributes.has("replacement") ? ` ${attributes.get("replacement")}` : "");
    }
    if (kind === "otherdirective") {
      return "#" + (attributes.get("directive") ?? "") + (attributes.has("text") ? ` ${attributes.get("text")}` : "");
    }
    return this.branch(node, depth, enumerators) + "\n#endif";
  }

  /** A conditional directive's branch, its items, its group (`group`), and the branches after it (`alternative`). */
  branch(node: F.Node, depth: number, enumerators: boolean): string {
    const kind = node.kind;
    let head: string;
    if (kind === "ifdirective" || kind === "elifdirective") {
      head = `#${kind === "ifdirective" ? "if" : "elif"} ${this.expression(node.subterms.get("condition"), COMMA)}`;
    } else if (kind === "ifdefdirective" || kind === "elifdefdirective") {
      const keyword = kind === "ifdefdirective" ? "if" : "elif";
      head = `#${keyword}${node.attributes.get("negated") ? "ndef" : "def"} ${this.name(node, "name")}`;
    } else head = "#else";
    const items = node.many.map((item) => this.node(item));
    let body = this.lines(items, (i, item) => this.item(item, depth, enumerators)).map((line) => "\n" + line).join("");
    const group = this.group(node);
    body += group ? "\n" + group : "";
    const alternative = node.subterms.get("alternative") ?? null;
    const tail = alternative === null ? "" : "\n" + this.branch(this.node(alternative), depth, enumerators);
    return head + body + tail;
  }

  // Declarators

  /** A declarator, and after it, where GCC writes it, the asm label its identifier holds, GNU's: before the GNU
   * attributes that end the declarator (`int *p asm("p") __attribute__((unused))`). */
  declarator(node: F.Node | undefined): string {
    const label = one(named(node)?.helpers.get("asm"));
    const written = this.nested(node);
    if (label === undefined) return written;
    const tail = trailingGnu(node as F.Node).map((a) => " " + this.text(a)).join("");
    return written.slice(0, written.length - tail.length) + " " + this.text(label) + tail;
  }

  /** A declarator, its declarators within it nested. */
  nested(node: F.Node | undefined): string {
    if (node === undefined) return "";
    const { kind, attributes } = node;
    let inner = this.nested(one(node.helpers.get("declarator")));
    if (kind === "iddeclarator") return this.name(node, "name") + this.attributesAfter(node);
    if (kind === "packdeclarator") return "..." + inner;
    if (kind === "pointerdeclarator" || kind === "referencedeclarator") {
      const parts = nodes(node.helpers.get("attributes")).map((a) => this.text(a));
      let written: string;
      if (kind === "pointerdeclarator") {
        written = node.helpers.has("scope") ? this.text(one(node.helpers.get("scope")) as F.Node) + "::*" : "*";
        parts.push(...nodes(node.helpers.get("qualifiers")).map((q) => q.attributes.get("keyword")));
      } else {
        written = attributes.get("rvalue") ? "&&" : "&";
      }
      return written + parts.join(" ") + (parts.length > 0 && inner !== "" ? " " + inner : inner);
    }
    if (kind === "parenthesizeddeclarator") return `(${inner})`;
    if (kind === "structuredbindingdeclarator") {
      return "[" + nodes(node.helpers.get("bindings")).map((b) => this.text(b)).join(", ") + "]";
    }
    const held = one(node.helpers.get("declarator"));
    if (held !== undefined && (held.kind === "pointerdeclarator"
      || held.kind === "referencedeclarator")) inner = `(${inner})`;
    if (kind === "arraydeclarator") {
      const inside = [...(attributes.get("static") ? ["static"] : []),
        ...nodes(node.helpers.get("qualifiers")).map((q) => q.attributes.get("keyword"))].join(" ");
      const size = node.subterms.get("size");
      const writtenSize = attributes.get("star") ? "*" : size !== null ? this.expression(size, ASSIGNMENT) : "";
      const both = inside !== "" && writtenSize !== "" ? inside + " " + writtenSize : inside + writtenSize;
      return inner + `[${both}]` + this.attributesAfter(node);
    }
    let written = inner + "(" + nodes(node.helpers.get("parameters")).map((p) => this.text(p)).join(", ") + ")";
    written += nodes(node.helpers.get("qualifiers")).map((q) => " " + q.attributes.get("keyword")).join("");
    if (attributes.has("ref_qualifier")) written += " " + attributes.get("ref_qualifier");
    if (node.helpers.has("exception")) written += " " + this.text(one(node.helpers.get("exception")) as F.Node);
    written += this.attributesAfter(node);
    const trailing = node.subterms.get("trailing_return") ?? null; // C++'s
    if (trailing !== null) written += " -> " + this.term(trailing);
    return written;
  }

  asmLabel(node: F.Node): string {
    return (node.attributes.get("keyword") ?? "asm") + `(${this.expression(node.subterms.get("label"), COMMA)})`;
  }

  specifiers(node: F.Node): string {
    return nodes(node.helpers.get("specifiers")).map((s) => this.text(s)).join(" ");
  }

  typeId(node: F.Node): string {
    return declaredText(this.specifiers(node), this.declarator(one(node.helpers.get("declarator"))), true);
  }

  parameter(node: F.Node): string {
    if (node.kind === "ellipsisparameter") return "...";
    const attributes = nodes(node.helpers.get("attributes"));
    let written = (attributes.length > 0 ? attributes.map((a) => this.text(a)).join(" ") + " " : "")
      + (node.attributes.get("this_keyword") ? "this " : "");
    const declarator = one(node.helpers.get("declarator"));
    written += declaredText(this.specifiers(node), this.declarator(declarator), abstract(declarator));
    const value = node.subterms.get("default") ?? null;
    return written + (value !== null ? ` = ${this.expression(value, ASSIGNMENT)}` : "");
  }

  templateParameter(node: F.Node): string {
    const attributes = node.attributes;
    let written: string;
    if (node.kind === "typeparameter") {
      written = node.helpers.has("constraint") ? this.text(one(node.helpers.get("constraint")) as F.Node)
        : attributes.get("key") ?? "typename";
    } else {
      written = "template <" + nodes(node.helpers.get("parameters")).map((p) => this.text(p)).join(", ") + ">";
      if (node.subterms.get("requires") !== null) written += " requires " + this.constraint(node.subterms.get("requires"));
      written += " " + attributes.get("key");
    }
    written += attributes.get("pack") ? "..." : "";
    if (node.helpers.has("name")) written += " " + this.name(node, "name");
    if (node.kind === "typeparameter") { // a type, or a template template parameter's name
      return written + (node.subterms.get("default") !== null ? " = " + this.term(node.subterms.get("default")) : "");
    }
    return written + (node.helpers.has("default") ? " = " + this.text(one(node.helpers.get("default")) as F.Node) : "");
  }

  exception(node: F.Node): string {
    if (node.kind === "noexceptspecifier") {
      const condition = node.subterms.get("condition");
      return "noexcept" + (condition !== null ? `(${this.expression(condition, COMMA)})` : "");
    }
    return "throw(" + this.list(node.many) + ")";
  }

  // Attributes

  attributeSpecifier(node: F.Node): string {
    const { kind, attributes } = node;
    const held = nodes(node.helpers.get("attributes"));
    if (kind === "standardattributespecifier") {
      const using = attributes.has("using_namespace") ? `using ${attributes.get("using_namespace")}: ` : "";
      return "[[" + using + held.map((a) => this.text(a)).join(", ") + "]]";
    }
    if (kind === "alignasspecifier") {
      const operand = this.keywordCall(attributes.get("keyword"), node.subterms.get("operand"));
      return attributes.get("pack") ? operand.slice(0, -1) + "...)" : operand;
    }
    if (kind === "gnuattributespecifier") return attributes.get("keyword") + "((" + held.map((a) => this.text(a))
        .join(", ") + "))";
    return "__declspec(" + held.map((a) => this.text(a)).join(" ") + ")";
  }

  attribute(node: F.Node): string {
    const attributes = node.attributes;
    let written = (attributes.has("namespace") ? `${attributes.get("namespace")}::` : "") + attributes.get("name");
    if (node.many.length > 0) written += "(" + this.list(node.many) + ")";
    return written + (attributes.get("pack") ? "..." : "");
  }
}

const TEXTS: Readonly<Record<string, Text>> = {
  error: (p, n) => p.invalid(n), missing: (p, n) => p.invalid(n),
  literal: (p, n) => p.literal(n),
  constant: (p, n) => E.constantText(n.attributes),
  userdefinedliteral: (p, n) => (n.helpers.has("literal") ? p.literal(one(n.helpers.get("literal")) as F.Node)
    : p.text(one(n.helpers.get("concatenation")) as F.Node)) + n.attributes.get("suffix"), // or its adjacent strings
  concatenatedstring: (p, n) => n.many.map((part) => p.expression(part, PRIMARY)).join(" "),
  variable: (p, n) => n.attributes.get("name"),
  idexpression: (p, n) => p.text(one(n.helpers.get("name")) as F.Node),
  thisexpression: () => "this",
  parenthesizedexpression: (p, n) => `(${p.expression(n.subterms.get("expression"), COMMA)})`,
  lambdaexpression: (p, n) => p.lambda(n), lambdadeclarator: (p, n) => p.lambdaDeclarator(n),
  defaultcapture: (p, n) => p.capture(n), simplecapture: (p, n) => p.capture(n), thiscapture: (p, n) => p.capture(n),
  initcapture: (p, n) => p.capture(n),
  foldexpression: (p, n) => p.fold(n), requiresexpression: (p, n) => p.requires_expression(n),
  simplerequirement: (p, n) => p.requirement(n), typerequirement: (p, n) => p.requirement(n),
  compoundrequirement: (p, n) => p.requirement(n), nestedrequirement: (p, n) => p.requirement(n),
  genericselection: (p, n) => p.generic(n), subscriptexpression: (p, n) => p.subscript(n), callexpression: (p,
    n) => p.call(n),
  functionalcastexpression: (p, n) => p.text(one(n.helpers.get("type")) as F.Node)
    + p.initializer(one(n.helpers.get("initializer")) as F.Node),
  memberexpression: (p, n) => p.member(n), postfixexpression: (p, n) => p.postfix(n),
  namedcastexpression: (p, n) => `${n.attributes.get("operator")}<${p.term(n.subterms.get("type"))}>`
    + `(${p.expression(n.subterms.get("operand"), COMMA)})`,
  typeidexpression: (p, n) => p.keywordCall("typeid", n.subterms.get("operand")),
  unaryexpression: (p, n) => p.unary(n),
  awaitexpression: (p, n) => "co_await " + p.expression(n.subterms.get("operand"), UNARY),
  sizeofexpression: (p, n) => p.sizeof(n),
  sizeofpackexpression: (p, n) => `sizeof...(${p.name(n, "pack")})`,
  alignofexpression: (p, n) => p.keywordCall(n.attributes.get("keyword"), n.subterms.get("operand")),
  noexceptexpression: (p, n) => p.keywordCall("noexcept", n.subterms.get("operand")),
  newexpression: (p, n) => p.newText(n), deleteexpression: (p, n) => p.deleteText(n), castexpression: (p,
    n) => p.cast(n),
  binaryexpression: (p, n) => p.binary(n), conditionalexpression: (p, n) => p.conditional(n),
  assignmentexpression: (p, n) => p.assignment(n),
  throwexpression: (p, n) => "throw" + (n.subterms.get("operand") !== null ? " " + p.expression(n.subterms.get("operand"),
    ASSIGNMENT) : ""),
  yieldexpression: (p, n) => "co_yield " + p.expression(n.subterms.get("operand"), ASSIGNMENT),
  packexpansion: (p, n) => p.packExpansion(n), initializerlist: (p, n) => p.initializerList(n),
  designatedinitializer: (p, n) => p.designated(n), fielddesignator: (p, n) => p.designator(n),
  indexdesignator: (p, n) => p.designator(n),
  compoundliteralexpression: (p, n) => `(${p.term(n.subterms.get("type"))})`
    + p.initializerList(one(n.helpers.get("initializer")) as F.Node),
  statementexpression: (p, n) => `(${p.statements(n)})`,
  extensionexpression: (p, n) => "__extension__ " + p.expression(n.subterms.get("operand"), UNARY),
  labeladdressexpression: (p, n) => "&&" + p.name(n, "label"),
  typeid: (p, n) => p.typeId(n),
  identifier: (p, n) => p.nameText(n), operatorname: (p, n) => p.nameText(n), conversionname: (p, n) => p.nameText(n),
  literaloperatorname: (p, n) => p.nameText(n), destructorname: (p, n) => p.nameText(n), templateid: (p,
    n) => p.nameText(n),
  qualifiedname: (p, n) => p.nameText(n),
  declspecifier: (p, n) => n.attributes.get("keyword"), cvqualifier: (p, n) => n.attributes.get("keyword"),
  primitivetypespecifier: (p, n) => n.attributes.get("keyword"),
  namedtypespecifier: (p, n) => p.specifier(n), typenamespecifier: (p, n) => p.specifier(n),
  decltypespecifier: (p, n) => p.specifier(n), placeholdertypespecifier: (p, n) => p.specifier(n),
  explicitspecifier: (p, n) => p.specifier(n),
  typeofspecifier: (p, n) => p.specifier(n), atomictypespecifier: (p, n) => p.specifier(n),
  bitintspecifier: (p, n) => p.specifier(n), classspecifier: (p, n) => p.classText(n), basespecifier: (p,
    n) => p.base(n),
  enumspecifier: (p, n) => p.enumText(n),
  iddeclarator: (p, n) => p.declarator(n), packdeclarator: (p, n) => p.declarator(n),
  pointerdeclarator: (p, n) => p.declarator(n), referencedeclarator: (p, n) => p.declarator(n),
  arraydeclarator: (p, n) => p.declarator(n), functiondeclarator: (p, n) => p.declarator(n),
  parenthesizeddeclarator: (p, n) => p.declarator(n), structuredbindingdeclarator: (p, n) => p.declarator(n),
  asmlabel: (p, n) => p.asmLabel(n),
  parameterdeclaration: (p, n) => p.parameter(n), ellipsisparameter: (p, n) => p.parameter(n),
  typeparameter: (p, n) => p.templateParameter(n), templatetemplateparameter: (p, n) => p.templateParameter(n),
  noexceptspecifier: (p, n) => p.exception(n), throwspecifier: (p, n) => p.exception(n),
  standardattributespecifier: (p, n) => p.attributeSpecifier(n), alignasspecifier: (p, n) => p.attributeSpecifier(n),
  gnuattributespecifier: (p, n) => p.attributeSpecifier(n), declspecspecifier: (p, n) => p.attributeSpecifier(n),
  attribute: (p, n) => p.attribute(n),
  enumerator: (p, n) => p.enumerator(n), comment: (p, n) => p.comment(n),
  definedexpression: (p, n) => `defined(${p.name(n, "name")})`,
  pragmaexpression: (p, n) => p.keywordCall("_Pragma", n.subterms.get("operand")),
  hasincludeexpression: (p, n) => `__has_include(${p.header(n)})`,
  ...Object.fromEntries(["includedirective", "definedirective", "ifdirective", "ifdefdirective", "elifdirective",
    "elifdefdirective", "elsedirective", "otherdirective"].map((kind) => [kind, (p: Printer, n: F.Node) => p.directive(n,
    0, false)])),
  equalinitializer: (p, n) => p.initializer(n), parenthesizedinitializer: (p, n) => p.initializer(n),
};

/** The expression as C source, parenthesized only where precedence requires. */
export function ToText(expression: unknown): string {
  return text(expression, E.DIALECT);
}

/** A term of `dialect`, a dialect of the C family, as its source, parenthesized only where precedence requires. */
export function text(expression: unknown, dialect: F.Dialect): string {
  const printer = new Printer(dialect);
  return printer.text(printer.node(F.term(expression)));
}
