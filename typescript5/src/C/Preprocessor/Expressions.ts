/**
 * Expressions of the C Preprocessor dialect: the preprocessing directives C and C++ share, each standard defining its own
 * (ISO/IEC 9899, 6.10; ISO/IEC 14882, [cpp]), `defined(name)` and `__has_include(header)` within their conditions,
 * and the comments kept among them, as mbse-programs has them, one set of directives for both languages
 * (`mbse:mbse-programs/python3/mbse/Programs/Ccpp/Syntax.py`, "Preprocessing directives [cpp]").
 *
 * It is the C family's dialect that both C and C++ read (mbse-basis [CAP-226: complete expression dialects](mbse:mbse-basis/docs/capabilities/CAP-226.md#decided), "Macros, and a preprocessor per family": "the
 * preprocessor is a dialect per family (C's, shared by C and C++ as each standard defines it ...)"), named `C
 * Preprocessor` (`Terms.dialectName`), its tag `c_preprocessor`. Its terms are values of its `Term`,
 * `Expressions.C.Preprocessor.Term`, the branch `c_preprocessor` of `Expressions.Framework.Term`: its own kinds and
 * invalid syntax. Its kinds are mbse-programs', with its names, lowercased as branch tags, and its properties in source
 * order, each a value object `Expressions.C.Preprocessor.<Kind>`:
 *
 * - The directives: `includedirective` (`#include <path>` where `system`, `#include "path"`, or `#include macro`; its
 *   `directive`, `include` or the extensions `include_next` and `import`), `definedirective` (`#define name
 *   replacement`, or, where `function_like`, `#define name(parameters, ...) replacement`, its replacement the text of
 *   its tokens, which are not a tree until the macro is used), the conditionals `ifdirective` (`#if condition`),
 *   `ifdefdirective` (`#ifdef name`, `#ifndef` where `negated`), `elifdirective`, `elifdefdirective` (C23's and C++23's)
 *   and `elsedirective`, each with its `items` and the branch after it, its `alternative` (an `#elif`, an `#elifdef` or an
 *   `#else`), as mbse-programs nests them, and `otherdirective` (`#directive text`: `#undef`, `#pragma`, `#error`,
 *   `#warning`, `#line`, `#embed`, and the null directive).
 * - `definedexpression`, `defined(name)`, mbse-programs' expression kind of a condition: its install adds it to C's and
 *   C++'s `Term`s, a condition's terms.
 * - `hasincludeexpression`, `__has_include(<path>)` where `system`, `__has_include("path")`, or
 *   `__has_include(macro)`, its header as an include directive holds it (ISO/IEC 9899, 6.10.1 in C23; ISO/IEC 14882,
 *   [cpp.cond], C++17's): 1 or 0 by whether the header is found, a condition's term, which its install adds to C's and
 *   C++'s `Term`s, as `defined`'s.
 * - `pragmaexpression`, `_Pragma(operand)`, the pragma operator (ISO/IEC 9899, 6.10.9 in C11, C99's; ISO/IEC 14882,
 *   [cpp.pragma.op], C++11's), its `operand` a string literal, a C or a C++ term: a `#pragma` directive written as a
 *   unary operator, which translation phase 4 runs as the directive its operand's text spells, so that a macro can
 *   expand to one. It is this dialect's *(agent)*, not C's and C++'s, as the standards specify it among the
 *   preprocessing directives, the preprocessor executes it, and its tokens are gone before any expression is parsed, as
 *   `defined`'s are: what it is is a directive's. As tokens it may stand anywhere, where an expression, a declaration, a
 *   statement or an enumerator may: its install adds it to C's and C++'s `Term`s, where it stands within an expression,
 *   and to C Types' and Cpp Types' `Term`s, among an enumeration's items, as the directives are; between statements or
 *   declarations, mbse-programs holds it as it holds a directive there, a term of this dialect.
 * - `comment`: `// text`, or with `block` `/* text *\/`, kept where mbse-programs keeps it, among an enumeration's
 *   enumerators and the directives; a `trailing` one ends the line of the item before it.
 *
 * A name is C's `Identifier` (`Expressions.C.Expressions.Identifier`), a preprocessing token the same in both
 * standards. A condition and an include's `macro` hold `Expressions.Framework.Term`: a C or a C++ term, as the
 * framework's shared kinds hold any dialect's (mbse-basis [CAP-226: complete expression dialects](mbse:mbse-basis/docs/capabilities/CAP-226.md#decided), "The framework's kinds with subterms stay shared"), each standard defining its own
 * condition's grammar. A conditional's `items` hold `Expressions.Framework.Term` too, where it stands in an enumeration's
 * body, whose items are C Types' or Cpp Types' terms (their enumerators, and this dialect's directives and comments, which
 * its install adds to both `Term`s). Where it stands between statements or declarations, the lines it governs, the
 * standard's group, are mbse-programs' grammar, not this dialect's, and a property of the directive holds them, as the
 * user decided: "For any dialect A if term T_A has a clause(s) that crosses over to another dialect's expression
 * language, the crossover should be modeled as a property of T_A" (mbse-programs, [the
 * port](mbse:mbse-programs/docs/proposals/port/README.md#stage-3-the-whole-tree-as-values)), since "mbse-expressions defines a dialect for expression grammar and mbse-programs defines a
 * dialect for statement, definition, and file grammar"; for C and C++, "3(a)" ([the port's Stage 4](mbse:mbse-programs/docs/proposals/port/README.md#stage-4-c-and-cpp)): "a preprocessor
 * directive between statements is a statement holding the directive term, and a conditional's statements a property of
 * that term, typed by an open union mbse-programs extends". Each conditional's (`ifdirective`, `ifdefdirective`,
 * `elifdirective`, `elifdefdirective`, `elsedirective`) is its `group`, of the open union
 * `Expressions.C.Preprocessor.Group`, a union with no branch of its own, which both of mbse-programs' languages, C's and
 * C++'s, extend with the statements or declarations a group holds in each. This dialect reads none of its branches: a
 * group is no term of it, its printer writes none of it (`C.Expressions.Text.Printer.group`, which a printer of the
 * statements overrides), and the framework's readers do not enter it, as it declares the union a boundary
 * (`Terms.boundaries`). Which language a condition or an item is of is the reading dialect's: from an enumeration, its
 * own (a C++ term in a C enumeration is refused), from this dialect's holder, either. A condition's macros' names, C's variables and C++'s identifiers, are
 * bound within it (`Kind.scopes`), as each names a macro, defined or not, never a value, and so are an include's macro's:
 * nothing refines `Let`.
 *
 * The editions it covers are data, which `define` writes: C's and C++'s (C11, C17, C23, C++17, C++20 and C++23), each
 * with its own kinds it has, by membership (`ONLY`), every kind in every edition but `elifdefdirective`, C23's and
 * C++23's (mbse-programs' `both(2023, 2023)`), and `hasincludeexpression`, C23's and C++17's to C++23's, added with
 * C++17, C++'s oldest here, so not guessed for a C++14 (`Standards.editionsSpec`'s `added`; C23 is not C's oldest, C11
 * is, which lacks it); and its grammar clauses (`GRAMMAR_CLAUSES`), each allowed or forbidden by each edition: a directive's name within
 * `otherdirective`, `#warning` (C23, C++23) and `#embed` (C23). `DIALECT` reads its kinds and the terms of C's
 * and C++'s expressions and types, which its conditions and items hold. Simplification leaves each of its kinds in the
 * residual, named. Its terms are written through the builders (mbse-basis [PRI-019: fluent builder
 * syntax](mbse:mbse-basis/docs/PRINCIPLES.md#PRI-019)):
 * `(t) => t.ifdefdirective((d) => d.name((i) => i.spelling("NDEBUG")))`.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
import { Repr } from "@mbse/schemas/Framework";

import * as FD from "../../Framework/Domains.js";
import * as FS from "../../Framework/Standards.js";
import * as F from "../../Framework/Terms.js";
import * as Cpp from "../../Cpp/Expressions/Expressions.js";
import * as CppTypes from "../../Cpp/Types/Expressions.js";
import * as C from "../Expressions/Expressions.js";
import * as K from "../Expressions/Kinds.js";
import * as CTypes from "../Types/Expressions.js";

const { repr } = Repr;

export const INCLUDEDIRECTIVE = "includedirective";
export const DEFINEDIRECTIVE = "definedirective";
export const IFDIRECTIVE = "ifdirective";
export const IFDEFDIRECTIVE = "ifdefdirective";
export const ELIFDIRECTIVE = "elifdirective";
export const ELIFDEFDIRECTIVE = "elifdefdirective";
export const ELSEDIRECTIVE = "elsedirective";
export const OTHERDIRECTIVE = "otherdirective";
export const DEFINEDEXPRESSION = "definedexpression";
export const HASINCLUDEEXPRESSION = "hasincludeexpression";
export const PRAGMAEXPRESSION = "pragmaexpression";
export const COMMENT = "comment";

/** The directives, in its `Term`'s order: with `pragmaexpression` and `comment`, what its install adds to C Types' and
 * Cpp Types' `Term`s. */
export const DIRECTIVES: readonly string[] = [INCLUDEDIRECTIVE, DEFINEDIRECTIVE, IFDIRECTIVE, IFDEFDIRECTIVE,
  ELIFDIRECTIVE, ELIFDEFDIRECTIVE, ELSEDIRECTIVE, OTHERDIRECTIVE];

/** Its own kinds, in its `Term`'s order, before invalid syntax. */
export const TAGS: readonly string[] = [...DIRECTIVES, DEFINEDEXPRESSION, HASINCLUDEEXPRESSION, PRAGMAEXPRESSION,
  COMMENT];

/** Its own helpers, the value object schemas its kinds hold that are no kind: none. */
export const HELPERS: readonly string[] = [];

/** The editions it covers, by their common names, C's then C++'s. */
export const EDITIONS: readonly string[] = ["C11", "C17", "C23", "C++17", "C++20", "C++23"];

/** The kinds that are not in every edition, each with the editions that have it, by their frame symbols (`Cpp17`),
 * from which `define` writes the kinds each edition has: membership, no minimum edition. */
export const ONLY: ReadonlyMap<string, readonly string[]> = new Map([[ELIFDEFDIRECTIVE, ["C23", "Cpp23"]],
  [HASINCLUDEEXPRESSION, ["C23", "Cpp17", "Cpp20", "Cpp23"]]]);

/** Its grammar clauses, each with the editions that allow it, every other forbidding it. */
export const GRAMMAR_CLAUSES: readonly FS.GrammarClause[] = [
  FS.values("otherdirective.directive 'warning'", OTHERDIRECTIVE, "directive", ["warning"], ["C23", "Cpp23"]),
  FS.values("otherdirective.directive 'embed'", OTHERDIRECTIVE, "directive", ["embed"], ["C23"]),
];

/** What an include directive's `directive` may be: `#include`, and the extensions `#include_next` and `#import`, as
 * mbse-programs' `IncludeKeyword` lists them. */
export const INCLUDES: readonly string[] = ["include", "include_next", "import"];

const ALTERNATIVES: ReadonlySet<string> = new Set([ELIFDIRECTIVE, ELIFDEFDIRECTIVE, ELSEDIRECTIVE]);
const ITEMS: ReadonlySet<string> = new Set([K.ENUMERATOR, ...DIRECTIVES, PRAGMAEXPRESSION, COMMENT,
  ...F.INVALID_KINDS.keys()]);

// where its grammar hands off to mbse-programs' statements and declarations: the framework's readers do not enter it
F.boundaries("Expressions.C.Preprocessor.Group");

/**
 * C Preprocessor's union of its kinds, added to the framework's terms as the branch `c_preprocessor`, its own kinds,
 * and its dialect's schema, whose singleton is `Expressions.C.Preprocessor`: run after `Framework.install`, in a
 * transaction of its own, before or after its family's other installs; run again, it writes nothing.
 * `definedexpression`, `hasincludeexpression` and `pragmaexpression` are added to C's and C++'s `Term`s, a condition's
 * terms and an expression's, and the directives, `pragmaexpression` and `comment` to C Types' and Cpp Types' `Term`s,
 * whose enumerations' bodies hold them; each created where its install has not run, as C's `Identifier`, a macro's
 * name, is. Its holder, `Expressions.C.Preprocessor.Expression`, refines `Expressions.Framework.Expression`, its `root`
 * narrowed to its `Term`.
 */
export function install(txn: any): any {
  const S = txn.Schemas;
  const Framework = txn.Expressions.Framework;
  const many = (element: any): any => S.OfContainer((c: any) => c.index([S.OfInt]).element([element]));
  /** The directives, as a union's branches: its own `Term`'s, and C Types' and Cpp Types'. */
  const held = (_: any): any[] => [
    (t: any) => t.name("includedirective").schema([_.IncludeDirective]),
    (t: any) => t.name("definedirective").schema([_.DefineDirective]),
    (t: any) => t.name("ifdirective").schema([_.IfDirective]),
    (t: any) => t.name("ifdefdirective").schema([_.IfdefDirective]),
    (t: any) => t.name("elifdirective").schema([_.ElifDirective]),
    (t: any) => t.name("elifdefdirective").schema([_.ElifdefDirective]),
    (t: any) => t.name("elsedirective").schema([_.ElseDirective]),
    (t: any) => t.name("otherdirective").schema([_.OtherDirective]),
  ];
  return txn.uid("mbse.Expressions.C.Preprocessor/1").mutations([(mu: any) => mu.upsert((u: any) => u.exists([(p: any) => p
    .symbols({
      Dialects: S.OfUnion, Dialect: S.OfObject, FrameworkTerm: S.OfUnion, Term: S.OfUnion,
      Expression: S.OfObject, IncludeDirective: S.OfObject, DefineDirective: S.OfObject,
      IfDirective: S.OfObject, IfdefDirective: S.OfObject, ElifDirective: S.OfObject,
      ElifdefDirective: S.OfObject, ElseDirective: S.OfObject, OtherDirective: S.OfObject,
      DefinedExpression: S.OfObject, HasIncludeExpression: S.OfObject, PragmaExpression: S.OfObject,
      Comment: S.OfObject,
      // the lines a conditional governs: mbse-programs' grammar, which extends it by schema extension
      Group: S.OfUnion,
      // C's and C++'s `Term`s, C Types' and Cpp Types', and C's `Identifier`, by name
      CTerm: S.OfUnion, CppTerm: S.OfUnion, CTypesTerm: S.OfUnion, CppTypesTerm: S.OfUnion,
      Identifier: S.OfObject
    })
    .spec([
      // its dialect: the singleton `Expressions.C.Preprocessor`, a branch of the framework's kind union of
      // dialects
      (_: any) => _.Dialect.name("Expressions.C.Preprocessor.Dialect").ref(true).singleton("Expressions.C.Preprocessor").adjacencies({
          domains: (a: any) => a.relation([Framework.Defines]).me("dialect"),
          operations: (a: any) => a.relation([Framework.Operates]).me("dialect"),
          standards: (a: any) => a.relation([Framework.Covers]).me("dialect"),
          grammar_clauses: (a: any) => a.relation([Framework.Specifies]).me("dialect")}),
      (_: any) => _.Dialects.name("Expressions.Framework.Dialect").branches([
          (t: any) => t.name("c_preprocessor").schema([_.Dialect])]),
      // its union of its kinds, and invalid syntax
      (_: any) => _.Term.name("Expressions.C.Preprocessor.Term").branches([
          ...held(_),
          (t: any) => t.name("definedexpression").schema([_.DefinedExpression]),
          (t: any) => t.name("hasincludeexpression").schema([_.HasIncludeExpression]),
          (t: any) => t.name("pragmaexpression").schema([_.PragmaExpression]),
          (t: any) => t.name("comment").schema([_.Comment]),
          (t: any) => t.name("error").schema([Framework.Error]),
          (t: any) => t.name("missing").schema([Framework.Missing]),
      ]),
      (_: any) => _.Identifier.name("Expressions.C.Expressions.Identifier"),
      // the lines a conditional governs between statements or declarations, an open union with no branch of its own:
      // mbse-programs' C and C++ grammars add their groups to it by schema extension
      (_: any) => _.Group.name("Expressions.C.Preprocessor.Group"),
      // `defined(name)` and `__has_include(header)`, a condition's terms, and `_Pragma("...")`, within an expression:
      // in C's and C++'s `Term`s
      (_: any) => _.CTerm.name("Expressions.C.Expressions.Term").branches([
          (t: any) => t.name("definedexpression").schema([_.DefinedExpression]),
          (t: any) => t.name("hasincludeexpression").schema([_.HasIncludeExpression]),
          (t: any) => t.name("pragmaexpression").schema([_.PragmaExpression])]),
      (_: any) => _.CppTerm.name("Expressions.Cpp.Expressions.Term").branches([
          (t: any) => t.name("definedexpression").schema([_.DefinedExpression]),
          (t: any) => t.name("hasincludeexpression").schema([_.HasIncludeExpression]),
          (t: any) => t.name("pragmaexpression").schema([_.PragmaExpression])]),
      // an enumeration's items: its directives, pragmas and comments too
      (_: any) => _.CTypesTerm.name("Expressions.C.Types.Term").branches([
          ...held(_), (t: any) => t.name("pragmaexpression").schema([_.PragmaExpression]),
          (t: any) => t.name("comment").schema([_.Comment])]),
      (_: any) => _.CppTypesTerm.name("Expressions.Cpp.Types.Term").branches([
          ...held(_), (t: any) => t.name("pragmaexpression").schema([_.PragmaExpression]),
          (t: any) => t.name("comment").schema([_.Comment])]),
      // the directives ([cpp]); a conditional's `items`, in an enumeration, its enumeration's items, and its `group`,
      // between statements or declarations, mbse-programs' grammar
      (_: any) => _.IncludeDirective.name("Expressions.C.Preprocessor.IncludeDirective").properties({
          directive: S.OfStr, path: S.OfStr, system: S.OfBool, macro: Framework.Term}),
      (_: any) => _.DefineDirective.name("Expressions.C.Preprocessor.DefineDirective").properties({
          name: _.Identifier, function_like: S.OfBool, parameters: many(_.Identifier),
          variadic: S.OfBool, replacement: S.OfStr}), // replacement: the text of its tokens
      (_: any) => _.IfDirective.name("Expressions.C.Preprocessor.IfDirective").properties({
          condition: Framework.Term, items: many(Framework.Term), group: _.Group, alternative: _.Term}),
      (_: any) => _.IfdefDirective.name("Expressions.C.Preprocessor.IfdefDirective").properties({
          negated: S.OfBool, name: _.Identifier, items: many(Framework.Term), group: _.Group,
          alternative: _.Term}),
      (_: any) => _.ElifDirective.name("Expressions.C.Preprocessor.ElifDirective").properties({
          condition: Framework.Term, items: many(Framework.Term), group: _.Group, alternative: _.Term}),
      (_: any) => _.ElifdefDirective.name("Expressions.C.Preprocessor.ElifdefDirective").properties({
          negated: S.OfBool, name: _.Identifier, items: many(Framework.Term), group: _.Group,
          alternative: _.Term}),
      (_: any) => _.ElseDirective.name("Expressions.C.Preprocessor.ElseDirective").properties({
          items: many(Framework.Term), group: _.Group}),
      (_: any) => _.OtherDirective.name("Expressions.C.Preprocessor.OtherDirective").properties({
          directive: S.OfStr, text: S.OfStr}),
      // `defined(name)` ([cpp.cond])
      (_: any) => _.DefinedExpression.name("Expressions.C.Preprocessor.DefinedExpression").properties({
          name: _.Identifier}),
      // `__has_include(header)` ([cpp.cond]): its header as an include's
      (_: any) => _.HasIncludeExpression.name("Expressions.C.Preprocessor.HasIncludeExpression").properties({
          path: S.OfStr, system: S.OfBool, macro: Framework.Term}),
      // `_Pragma(operand)` ([cpp.pragma.op]): a string literal, a C or a C++ term
      (_: any) => _.PragmaExpression.name("Expressions.C.Preprocessor.PragmaExpression").properties({
          operand: Framework.Term}),
      // a comment: `text` excludes its delimiters; a `trailing` one ends the line of the item before it
      (_: any) => _.Comment.name("Expressions.C.Preprocessor.Comment").properties({
          block: S.OfBool, text: S.OfStr, trailing: S.OfBool}),
      // its holder, the root of an expression tree: a reference object refining the framework's, its `root`
      // narrowed to its `Term`
      (_: any) => _.Expression.name("Expressions.C.Preprocessor.Expression").ref(true).refines([Framework.Expression]).properties({
          root: _.Term}),
      (_: any) => _.FrameworkTerm.name("Expressions.Framework.Term").branches([ // a branch added: schema extension
          (t: any) => t.name("c_preprocessor").schema([_.Term])]),
    ])]))]);
}

/**
 * C Preprocessor's dialect as data: the singleton `Expressions.C.Preprocessor` owning the editions it covers, by
 * designation (`standards`), C's ISO/IEC 9899:2011, 2018 and 2024 and C++'s ISO/IEC 14882:2017, 2020 and 2024, each with
 * its formal reference's parts, its common name and its own kinds it has (`ONLY`), C++17's `hasincludeexpression` added
 * there, not flagged `before`, and its grammar clauses by name (`grammar_clauses`), each allowed or forbidden by each
 * edition (`GRAMMAR_CLAUSES`). Run after `install`, in a transaction of its own; run again, it writes nothing. Its frame binds the dialect (`dialect`), each edition by its
 * common name spelled as an identifier (`C11`, `Cpp17`) and each grammar clause by its index (`grammar_clause_0`).
 */
export function define(txn: any): any {
  const [OWN, Standard] = [txn.Expressions.C.Preprocessor, txn.Expressions.Framework.Standard];
  const every = (OWN.Term.as_schema().branches as readonly any[]).filter((branch) => TAGS.includes(branch.name));
  /** The kinds an edition has, by its frame symbol: each not in `ONLY`, and each that lists it there. */
  const kinds = (edition: string): any[] => every.filter((branch) => (ONLY.get(branch.name) ?? [edition])
    .includes(edition)).map((branch) => branch.schema);
  const [clauses, specs] = FS.grammarClausesSpec(txn, "dialect", GRAMMAR_CLAUSES, new Map(
    (OWN.Term.as_schema().branches as { name: string; schema: unknown }[]).map((b) => [b.name, b.schema])),
  [K.C_EDITIONS, K.CPP_EDITIONS]);
  return txn.uid("mbse.Expressions.C.Preprocessor.define/1").mutations([(mu: any) => mu.upsert((u: any) => u.exists([(p: any) => p
    .symbols({ dialect: OWN.Dialect, C11: Standard, C17: Standard, C23: Standard, Cpp17: Standard, Cpp20: Standard,
      Cpp23: Standard, ...clauses })
    .spec([
      (_: any) => _.dialect.standards({
        "ISO/IEC 9899:2011": (e: any) => e.standard(_.C11), "ISO/IEC 9899:2018": (e: any) => e.standard(_.C17),
        "ISO/IEC 9899:2024": (e: any) => e.standard(_.C23), "ISO/IEC 14882:2017": (e: any) => e.standard(_.Cpp17),
        "ISO/IEC 14882:2020": (e: any) => e.standard(_.Cpp20),
        "ISO/IEC 14882:2024": (e: any) => e.standard(_.Cpp23) }),
      (_: any) => _.C11.bodies(["org.iso", "ch.iec"]).number("9899").revision((r: any) => r.year(2011n)).names(
        ["C11"]),
      (_: any) => _.C17.bodies(["org.iso", "ch.iec"]).number("9899").revision((r: any) => r.year(2018n)).names(
        ["C17"]),
      (_: any) => _.C23.bodies(["org.iso", "ch.iec"]).number("9899").revision((r: any) => r.year(2024n)).names(
        ["C23"]),
      (_: any) => _.Cpp17.bodies(["org.iso", "ch.iec"]).number("14882").revision((r: any) => r.year(2017n)).names(
        ["C++17"]),
      (_: any) => _.Cpp20.bodies(["org.iso", "ch.iec"]).number("14882").revision((r: any) => r.year(2020n)).names(
        ["C++20"]),
      (_: any) => _.Cpp23.bodies(["org.iso", "ch.iec"]).number("14882").revision((r: any) => r.year(2024n)).names(
        ["C++23"]),
      // --- the kinds each edition has, each entry flagged by what is true beyond it; `__has_include` added with
      // C++17 (and with C23, not C's oldest here) ---
      ...FS.editionsSpec([K.C_EDITIONS, K.CPP_EDITIONS],
        new Map([...K.C_EDITIONS, ...K.CPP_EDITIONS].map((edition) => [edition, kinds(edition)])),
        every.filter((branch) => branch.name === HASINCLUDEEXPRESSION).map((branch) => branch.schema)),
      ...specs,
    ])]))]);
}

/** A helper property's nodes: one, or each of many. */
function nodes(value: F.Node | readonly F.Node[]): readonly F.Node[] {
  return value instanceof F.Node ? [value] : value;
}

/** A directive's kind as mbse-programs names its class, in messages: `IfDirective`. */
function label(kind: string): string {
  return ({ [INCLUDEDIRECTIVE]: "IncludeDirective", [IFDIRECTIVE]: "IfDirective", [IFDEFDIRECTIVE]: "IfdefDirective",
    [ELIFDIRECTIVE]: "ElifDirective", [ELIFDEFDIRECTIVE]: "ElifdefDirective", [ELSEDIRECTIVE]: "ElseDirective" } as
    Record<string, string>)[kind] as string;
}

/** A node's checks, and its helpers' in turn: an include's or a `__has_include`'s path or macro, an include's directive,
 * a conditional's branch after it and its items (an enumeration's: enumerators, directives, pragmas and comments), each
 * as mbse-programs checks it, a pragma's operand a string literal, and a name's spelling, as C's identifiers are
 * checked. */
export function problems(node: F.Node): string[] {
  const { kind, attributes } = node;
  const found: string[] = [];
  const header = new Map([[INCLUDEDIRECTIVE, "an IncludeDirective"], [HASINCLUDEEXPRESSION, "a HasIncludeExpression"]])
    .get(kind);
  if (header !== undefined && attributes.has("path") === (node.subterms.get("macro") !== null)) {
    found.push(`${header} has a path or a macro`);
  }
  if (kind === INCLUDEDIRECTIVE) {
    const directive = attributes.get("directive");
    if (directive !== undefined && !INCLUDES.includes(directive)) {
      found.push(`IncludeDirective.directive cannot be ${repr(directive)}`);
    }
  }
  const alternative = node.subterms.get("alternative") ?? null;
  if (alternative !== null && !ALTERNATIVES.has(F.kindOf(alternative)[0])) {
    found.push(`an ${label(kind)}'s alternative is an elifdirective, an elifdefdirective or an elsedirective`);
  }
  if (ALTERNATIVES.has(kind) || kind === IFDIRECTIVE || kind === IFDEFDIRECTIVE) {
    if (node.many.some((item) => !ITEMS.has(F.kindOf(item)[0]))) {
      found.push(`an ${label(kind)}'s items are enumerators, directives, pragmas and comments`);
    }
  }
  const operand = node.subterms.get("operand") ?? null; // a pragma's; where it has none, the framework says so
  if (kind === PRAGMAEXPRESSION && operand !== null && !K.stringLiteral(operand)) {
    found.push("a PragmaExpression's operand is a string literal");
  }
  if (kind === "identifier") found.push(...K.identifierProblems(attributes.get("spelling")));
  for (const value of node.helpers.values()) for (const inner of nodes(value)) found.push(...problems(inner));
  return found;
}

/** A kind's checks, and its helpers' (a macro's name's spelling). */
function check(tag: string): (record: any) => string[] {
  return (record) => problems(F.node(tag, record));
}

/** The macros' names a condition holds, C's variables and C++'s identifiers used as expressions: what it binds within
 * itself, as each names a macro, defined or not. */
export function macros(condition: unknown): ReadonlySet<string> {
  const names = new Set<string>();
  if (condition === null || condition === undefined) return names;
  for (const term of F.walk(condition)) {
    const [tag] = F.kindOf(term);
    if ((tag === "variable" || tag === "idexpression") && F.nameOf(term) !== null) names.add(F.nameOf(term));
  }
  return names;
}

/** What each of a conditional's arguments has bound: its condition, its macros' names; its branch after it and its
 * items, nothing. */
function conditionScopes(tag: string): (record: any) => ReadonlySet<string>[] {
  return (record) => {
    const node = F.node(tag, record);
    return [macros(node.subterms.get("condition")), new Set(), ...node.many.map(() => new Set<string>())];
  };
}

/** What an include's or a `__has_include`'s macro has bound: its macros' names, as a condition's. */
function headerScopes(tag: string): (record: any) => ReadonlySet<string>[] {
  return (record) => [macros(F.node(tag, record).subterms.get("macro"))];
}

/** How the framework reads its own kinds. */
function kinds(): Record<string, F.Kind> {
  const application = (tag: string, options: F.KindOptions = {}) =>
    new F.Kind(F.APPLICATION, { signature: new FD.Opaque(), check: check(tag), ...options });
  return {
    [INCLUDEDIRECTIVE]: application(INCLUDEDIRECTIVE, { optional: ["macro"], scopes: headerScopes(INCLUDEDIRECTIVE) }),
    [DEFINEDIRECTIVE]: application(DEFINEDIRECTIVE, { required: ["name"] }),
    [IFDIRECTIVE]: application(IFDIRECTIVE, { optional: ["alternative"], scopes: conditionScopes(IFDIRECTIVE) }),
    [IFDEFDIRECTIVE]: application(IFDEFDIRECTIVE, { required: ["name"], optional: ["alternative"] }),
    [ELIFDIRECTIVE]: application(ELIFDIRECTIVE, { optional: ["alternative"], scopes: conditionScopes(ELIFDIRECTIVE) }),
    [ELIFDEFDIRECTIVE]: application(ELIFDEFDIRECTIVE, { required: ["name"], optional: ["alternative"] }),
    [ELSEDIRECTIVE]: application(ELSEDIRECTIVE),
    [OTHERDIRECTIVE]: application(OTHERDIRECTIVE),
    [DEFINEDEXPRESSION]: application(DEFINEDEXPRESSION, { required: ["name"] }),
    [HASINCLUDEEXPRESSION]: application(HASINCLUDEEXPRESSION, { optional: ["macro"],
      scopes: headerScopes(HASINCLUDEEXPRESSION) }),
    [PRAGMAEXPRESSION]: application(PRAGMAEXPRESSION),
    [COMMENT]: application(COMMENT),
  };
}

/** The dialects whose terms are its subterms, read when first needed: C's and C++'s expressions, a condition's, and
 * their types, an enumeration's items. */
function reads(): readonly F.Dialect[] {
  return [C.DIALECT, CTypes.DIALECT, Cpp.DIALECT, CppTypes.DIALECT];
}

/** The C Preprocessor dialect: its kinds, as the framework reads them, and the terms of the C family's expressions and
 * types. */
export const DIALECT = new F.Dialect("C.Preprocessor", kinds(), { domain_of: K.untyped, reads });
