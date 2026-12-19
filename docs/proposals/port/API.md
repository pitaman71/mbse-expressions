<!-- nav -->
[← Porting to the stabilized mbse-schemas](README.md) · [Home](../../../README.md)

# The API after the complete dialects' stage 4 (as settled in the port's stages 2a, 2b and 3, and the dialects' stages 2 to 4)

Since the complete dialects' stage 2 ([the dialects proposal](../dialects/README.md#stages)), Basic
is Patterns, Python is Python3, and Ccpp is C and Cpp; `Expressions.Framework.Term` is the union of the dialects' `Term`s
(`Expressions.<path>.Term`, each the value union of its kinds). Since the namespace rename, each dialect lives at
`Expressions.<Family>.<Dialect>`, its path (`Patterns.Expressions`, `Python.Python3`, `TypeScript.TypeScript5`,
`C.Expressions`, `Cpp.Expressions`, `SystemVerilog.Expressions`, `MATLAB.Expressions`, `Excel.Expressions`,
`LaTeX.Expressions`): its schemas, its Python package (`mbse.Expressions.C.Expressions`) and its TypeScript module
(`src/C/Expressions`, `@mbse/expressions/C/Expressions`) are named by it, and its name is `Terms.dialect_name(path)`.
The sections below show the API as it now is; the items settled in earlier stages (below, "Settled while building", 1 to
29) keep the names of their stage, and "Settled in the complete dialects' stage 2" says what changed.

The port's stage 2 replaces `Framework/Terms` and mbse-schemas' `Bindings` with terms stored in a store
([the proposal](README.md), Decided, 1 and 2; its model, `Framework.py` and `Basic.py`). This
page says what replaces the old API, the smallest change that satisfies the decisions, so that stage 2b ports the other
dialects and the translators to it. Python is shown; TypeScript has the same names (functions in camelCase where the
old API had them so: `nameOf`, `formOf`), `store.transaction(() => ...)` for `with store.transaction():`, `bigint` for
`int` and `null` for `None`.

## The installs

```python
from mbse.Schemas.Framework import Builders
from mbse.Expressions import Framework
from mbse.Expressions.Patterns import Expressions as Patterns
from mbse.Expressions.Python import Python3
from mbse.Expressions.TypeScript import TypeScript5
from mbse.Expressions.ISOIEC11404 import Expressions as ISOIEC11404
from mbse.Expressions.IEEE754 import Expressions as IEEE754
from mbse.Expressions.IEEE1164 import Expressions as IEEE1164
from mbse.Expressions.Unicode import Expressions as Unicode

store = Builders.Store()
store.transaction(Framework.install)        # Expressions.Framework: Term (no branch yet), Literal, Call, Variable, Let,
                                            # List, Mapping, Pair, Error, Missing, Expression, HasRoot,
                                            # Schemas.OfExpression's adjacency `expression`; Dialect, Domain, DomainKind,
                                            # Defines, Operates, HasDomain and Schemas.OfAny's adjacency `domain`
for standard in (ISOIEC11404, IEEE754, IEEE1164, Unicode):  # the standard dialects, before those that use them:
    store.transaction(standard.install)                      # each its singleton, its kinds of domain, its domains' schemas
store.transaction(Patterns.install)         # Expressions.Patterns.Expressions.Term, its union (the shared kinds, its
                                            # own Quantifier, error and missing), added to Term as the branch
                                            # `patterns`; its holder Expressions.Patterns.Expressions.Expression,
                                            # refining Expression; its dialect schema (singleton
                                            # `Expressions.Patterns.Expressions`) and its operations, each an
                                            # OfExpression
store.transaction(Python3.install)          # Expressions.Python.Python3.Term, the branch `python3`, its holder, ...
store.transaction(TypeScript5.install)      # Expressions.TypeScript.TypeScript5.Term, Type and Pattern, the branch
                                            # `typescript5`, ...
store.transaction(Patterns.define)          # data: Patterns' dialect naming its operations, which validation reads
```

`Patterns.define` writes Patterns' dialect's data: the singleton `Expressions.Patterns.Expressions` names each operation
(`Expressions.Framework.Operates`); its frame binds the dialect (`dialect`). The domains Patterns owned are the standard
dialects' since domains as data's stage 1 (item 112): each standard dialect's `define` owns its domains by name
(`Expressions.Framework.Defines`), its frame binding the dialect and each domain by its name. Validation reads
Patterns' operations so named, from the store of the term's holder, since domains as data's stage 2 (item 125), so
`Patterns.define` runs before a Patterns term is validated or inferred; evaluation does not need it, and inference reads
its code signatures, `Domains.SIGNATURES`, the same names. Every other dialect's install adds
its singleton schema too (`Expressions.Python.Python3.Dialect`, singleton `Expressions.Python.Python3`), with no operations or domains
yet (below, Settled in stage 3). A store holds any number of dialects, each install adding its own; where it holds a single one, `Framework.Term` is
a union of one branch, which mbse-schemas allows since 0.26.6 (item 41). Each install and `define` write their schemas and data in the builders' fluent syntax
(P-019), not from tables of their own.

`Framework.install` (in `Framework/Terms.py`, `Framework/Terms.ts`) and `Patterns.install` (in
`Patterns/Expressions/Expressions`) are module-scope `install(txn)` functions as drafted, each one transaction (an install
and what uses it are separate transactions: mbse-schemas, Object identity, Decided, 96 in [CAP-124: writes all-or-nothing in transactions](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-124.md#decided)). Run again, each writes
nothing. Every other dialect has its own install, run after the framework's, which adds its union of its kinds to
`Expressions.Framework.Term` by schema extension, as Patterns' does; `mbse.Expressions.install(store)` is not given (it
would be a helper over the installs): a program runs the installs it needs.

## Building an expression

An expression is an `Expressions.Framework.Expression`, a reference object whose `root` is a term, a value of
`Expressions.Framework.Term`, nested: its dialect, then its kind. It is built in a store, within a transaction, through
the builders. Each dialect has its own expression too, its holder: `Expressions.<path>.Expression` refines
`Expressions.Framework.Expression` and narrows its `root` to the dialect's `Term`, so its root is a term of that dialect
alone, and `HasRoot` links it as it links any expression (item 46). A dialect's writers write a holder's root
directly (`store.Expressions.Patterns.Expressions.Expression(lambda e: e.root(person.age.ge(18)))`); spelled out with the builders:

```python
with store.transaction():
    positive = store.Expressions.Framework.Expression(lambda e: e.root(lambda r: r.as_value(lambda a: a.as_union(
        lambda t: t.patterns(lambda p: p.call(lambda c: c.callable("gt").arguments([
            lambda x: x.as_union(lambda t: t.patterns(lambda p: p.call(lambda c: c.callable("add").arguments([
                lambda y: y.as_union(lambda t: t.patterns(lambda p: p.variable(lambda v: v.name("x")))),
                lambda y: y.as_union(lambda t: t.patterns(lambda p: p.literal(lambda l: l.value(lambda v: v.as_scalar(1))))),
            ])))),
            lambda x: x.as_union(lambda t: t.patterns(lambda p: p.literal(lambda l: l.value(lambda v: v.as_scalar(0))))),
        ])))))))
```

The shared kinds' subterms (a call's `arguments`, a let's `value`) hold `Term`, so each term in them names its dialect;
a dialect's own kinds' subterms (a quantifier's `body`, a Python3 `binop`'s `left`) hold its union, so each names its
kind alone. A literal holds any value (`value`, an unrestricted `Schemas.OfAny`), its spelling (`text`) and what is
wrong with it (`problems`), where a parser read it.

A term value may also be built alone, a value with no identity, `store.Expressions.Framework.Term(spec)`, within a
transaction: what tests and evaluators that need no expression object use. A transaction's expression (an upsert, as
`check.py` writes `x + 1 > 0`) builds one the same way.

**Writers stay** (Decided, 10, until mbse-codegen-python moves off them; then they go with the builders' `set`,
`argument` and `arguments`). C's writers stay beyond that (and C++'s, which are C's, writing C++'s terms), as the user
decided reviewing stage 5 (2026-11-04, mbse-basis [CAP-229: the C expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-229.md#decided)): "4. for
codegen, we keep the writers separately because they emit code not just wire format for the model". A `Writer` is now a
spec: a callable that writes a term through the builders. Called with the `Visitors.OfProperty` of a term property
(`root`), the `Visitors.OfAny` of a container's element (`arguments`) or the `Visitors.OfUnion` of a term value
(`Term(...)`), it selects its kind's branch and writes its members, so it goes wherever a term is written:

```python
from mbse.Expressions.Patterns.Expressions import Expressions as E

x = E.variable("x")
with store.transaction():
    positive = store.Expressions.Framework.Expression(lambda e: e.root(x.add(1).gt(0)))   # the same expression
    term = store.Expressions.Framework.Term(x.add(1).gt(0))                                # a term value alone
```

A writer's argument is a spec: a writer, a native value (a literal), a term value read from a store, which is copied
(mbse-schemas copies a value given whole), or a callable taking the `Visitors.OfUnion` of a term value
(`E.DIALECT.spec(x)` makes a writer of any of them, a callable given Patterns' union). A writer knows its dialect
(`Writer(write, dialect)`): where it is given a value of `Term`, it selects its dialect's branch first.
`E.literal(value)` takes a basic scalar alone: a term carries no domain (stage 3). `E.list_(*elements)` and
`E.mapping(*(key, value))` write the container constructors. Python's `Text.FromFunction(function)`, which read a writer from a function's source, is removed, as the
user decided (2026-10-30; [the proposal](README.md), the decision on `Python.Text.FromFunction`): expressions are
written with the writers.

## Reading an expression

A term is read only through mbse-schemas' readers (`Readers.OfUnion`, `Readers.OfObject`, `Readers.OfAny`): a term's
kind is the branch it holds, its properties the branch's members. `Framework.Terms` gives the generic reads that
every evaluator, validator and translator shares, over any dialect's kinds:

| | |
|---|---|
| `Terms.term(x)` | the term value (a `Readers.OfUnion` of `Expressions.Framework.Term`) of an `Expression`, its `root` property's reader, a `Readers.OfAny` holding one, or a term value itself |
| `Terms.kind_of(term)` | the branch its dialect's `Term` holds, `(tag, record)`: `("call", <Readers.OfObject>)`, through `Term`'s branch where it is a value of `Term` |
| `Terms.dialect_of(term)` | the name of its dialect's `Term`: `"Expressions.Patterns.Expressions.Term"` |
| `Terms.form(term)` | its `Form`: `kind`, `attributes` (its scalar properties set, by name: `{"callable": "add"}`) and `arguments` (its terms, in order: the term properties in declaration order, its subterms, then a container of terms' elements) |
| `Terms.name_of(term)`, `Terms.operator_of(term, kind)` | the name a reference, binding or quantifier binds or refers to; an application's or quantifier's operator, its kind's `operator` property or its tag |
| `Terms.walk`, `Terms.fold`, `Terms.same` | as before, over term values: a term is a nested value, so there is no sharing and no cycle |

Which properties are subterms, variadic arguments or attributes is read from the schema: a property whose schema is
`Expressions.Framework.Term` or a dialect's `Term` (`Expressions.<path>.Term`) is a subterm, one holding a container of
terms the variadic arguments, any other an attribute. `x + 1 > 0` reads:

```python
from mbse.Expressions.Framework import Terms

term = Terms.term(positive)                         # positive.root, as a Readers.OfUnion
tag, call = Terms.kind_of(term)                     # "call", the branch's Readers.OfObject
assert tag == "call" and call.callable.get() == "gt"
form = Terms.form(term)                             # Form("call", {"callable": "gt"}, (<add(x, 1)>, <0>))
assert Terms.name_of(Terms.form(form.arguments[0]).arguments[0]) == "x"
```

## Evaluating an expression

An evaluator takes a term value (or anything `Terms.term` reads one from) and a scope, as before:

```python
from mbse.Expressions.Patterns.Expressions import Evaluators
assert Evaluators.OfAny(positive, {"x": 1}) is True       # an Expression, or Terms.term(positive)
assert Evaluators.OfAny(term, {"x": -1}) is False
```

Values are taken by the schemas they are written with (stage 3): ints unbounded, floats binary64, `list` and `mapping`
giving `Domains.Collection`s. `Evaluators.OfLiteral`, `OfCall`, `OfVariable`, `OfLet` and `OfQuantifier` evaluate one kind, raising `TypeError` for a
term of another. `E.DIALECT.validate(term, bound, core)` and `E.DIALECT.infer(term, environment)` take a term as an
evaluator does, held by an expression: a Patterns call is checked against the operations of its holder's store (item
125); `Symbolics.free(term, dialect)` and `Symbolics.imports(term, dialect)` take the dialect whose kinds they
read. Partial evaluation gives its residual as a `Writer`, written where the caller wants it:
`e.root(Partials.OfAny(term, {"x": 1}))`; a subterm it keeps is the term value read, copied when written.

## What a dialect module provides

| | Python | TypeScript |
|---|---|---|
| its install, adding its union of its kinds to `Term` | `Expressions.install(txn)` | `Expressions.install(txn)` |
| its kinds: how the framework reads each branch it adds (a `Terms.Kind`: its role, the properties naming what it binds and its operator, its vocabulary and whether it is `closed`, its required properties, its own checks) and its `Terms.Dialect` (path, kinds, a native's domain), with `validate` and `infer` | `Expressions.DIALECT` | `Expressions.DIALECT` |
| its operations and domains as data (Patterns' operations; the standard dialects' domains, item 112) | `Expressions.define(txn)` | the same |
| its writers, while they stay | `Expressions.Writer`, `variable`, `literal`, ... | the same |
| its evaluator | `Evaluators.OfAny(term, scope)`, `Evaluators.INTERPRETER` | the same |

A `Terms.Dialect` names its kinds by the branch tags of its union, `union` (`Expressions.<path>.Term`), the branch
`tag` (its name in lowercase) of `Term`; its `path` (`"C.Expressions"`) gives its `name()`, by `Terms.dialect_name`
(TypeScript `Terms.dialectName`): its own name, or its family's where its own is `Expressions` (`C`, `MATLAB`,
`LaTeX`); it reads the framework's kinds of invalid syntax besides its own, and only its
own union's terms. `Dialect.make(form)` gives the `Writer` of a
form, so a translator builds the target term through the builders, and its caller writes it in a transaction.

## What goes

Since the namespace rename: the package `mbse.Expressions.Dialects` (TypeScript `src/Dialects`, and the exports
`@mbse/expressions/Dialects/<name>`), each dialect's schemas named `Expressions.<name>`, and the names `Matlab` and
`Latex` (now `MATLAB` and `LaTeX`), with no alias.

Since the complete dialects' stage 2: the modules `Dialects.Basic`, `Dialects.Python` and `Dialects.Ccpp` (renamed, no
alias), the `<dialect>_<kind>` branch tags, SystemVerilog's `PREFIX` and `kind_of`, and the translators' `_label`.

Since stage 3: every kind's `domain`; the writers' `domain` arguments and the conversion writers (`convert`,
`reinterpret`, `pack`, `unpack`) and those operations; Basic's registry (`Domains.register`, `registered`, `name_of`),
typed values (`Domains.Value`, `value`) and the translators' conversions of typed literals (Basic and Ccpp, Basic and
SystemVerilog); tutorial 4. Since stage 2: `Terms.Declared`, `Term`, `Builder`, `AnyBuilder`, `ValueProperty`, `Arguments` and `used_by`, `register`, the term
dataclasses (`OfLiteral.Data`, ...) and their `Spec`s and `resolve`, each kind's meta-schema `Schema`, a dialect's
`Builders` and `Schema`, `Domains.Schema`, `to_plain` and `from_plain` (a domain is named), and reads through
`Validators.properties_of`, `ListRecord`, `entries_of` (`Framework.Objects` reads data objects through `Readers`).
Basic's `operation` is the framework's `call`: its property `name` is `callable`.

## Settled while building, for the user's review

1. **Resolved, by mbse-schemas 0.26.3: a literal's `value` is the drafted `OfAny` of the five basic scalars**
   (`S.OfAny(lambda a: a.schemas([S.OfBool, S.OfInt, S.OfFloat, S.OfStr, S.OfBytes]))`, as in
   `Framework.py`). Under 0.26.2 it was briefly a value of any schema, because 0.26.2 wrote a restricted
   `OfAny`'s value untagged and could not read a `str`, a `bytes` or a NaN back. 0.26.3 writes such a value bare only
   where exactly one of its schemas writes that form, otherwise wrapped, kind then schema, and reads it back without
   guessing (mbse-basis PRI-025, PRI-026, CAP-069): `{"literal": {"value": 1}}`, `1.5`, `true`, `-0.0`, but
   `{"scalar": {"str": "x"}}`, `{"scalar": {"bytes": "AQ=="}}`, `{"scalar": {"float": "NaN"}}`. The schema now refuses
   anything else, as the builders write it (`property 'value' does not hold a value of Expressions.Framework.Term`, a
   `TypeError`), so validation's "a literal must hold a basic scalar" check, which nothing can reach, is gone.
2. **(Superseded in stage 3: a term carries no domain, and the registry is gone.) A term's `domain` names a domain registered in Basic's `Domains`** (`Domains.register(name, domain)`) until stage 3
   makes domains objects defined by dialects: a writer given an unregistered domain raises `LookupError`, a name that
   is not registered is a validation problem, and partial evaluation keeps a subterm whose value is of an unregistered
   domain, as it keeps one with no literal.
3. **What reads each kind is a `Terms.Kind`** (role, the names of the properties that bind and that name the operator,
   vocabulary, required properties, checks), as the old kinds' class variables were; a kind's subterms, variadic
   arguments and attributes are read from its schema, not declared. A Kind is not a model class: it says how evaluators
   read a kind, until vocabularies are data (question 11).
4. **Writers are specs** (above), and a term value given where a term is written is copied: so a residual, a
   translation and a writer can hold a term read from a store.
5. **`Framework.Objects`** reads the data objects evaluators read (`get`, `has`, `entries`, equality), ported from the
   `overhauls/meta-schemas` branch: a reference object is one whose schema is a reference object schema (`ref`), with
   no `as_identity`; its identity, for equality, is the object itself.
6. **Cycles and sharing go**: a term is a nested value, so `walk`, `fold`, validation and evaluation no longer look for
   them, and the cases about them assert that a term written into another is copied. A kind's subterm that referred to a
   definition (`REFERS`, mbse-patterns' predicates) is a by-name attribute when that dialect is ported.
7. **The builders write any scalar into a basic scalar's property**, so validation still reports a wrong one ("a call's
   callable must be a str, got int"). A literal's value is not such a property: its schema, an `OfAny` of the basic
   scalars, refuses anything else as it is written (item 1).
8. **The tests build a term through one helper per notebook**, `term(spec)`: a transaction around
   `store.Expressions.Framework.Term(E.DIALECT.spec(spec))`. Writing that transaction out at each of several hundred
   uses would bury what each case asserts; against P-019 ("helper functions that build a model through the builders
   are such a DSL") it is the one exception, and it builds through the writers that the decisions keep for now.
9. **The corpus holds Basic's three cases** (`expression`, `domains`, `collections`), each a term value written nested
   under `Expressions.Framework.Term`; the other dialects' cases, and their files, return with stage 2b. A domain the
   corpus names is registered by it (`binary32 roundTowardZero`, `state`, ...).

Settled in stage 2b:

10. **A dialect's kinds are branches of `Expressions.Framework.Term` named `<dialect>_<kind>`** (lowercase dialect:
    `python_binop`, `latex_frac`), their schemas `Expressions.<Dialect>.<Kind>`, every kind with `domain`: every dialect
    adds its kinds to the one union, and several have a `binary`, a `constant` or a `member`. A dialect reuses the
    framework's `literal`, `variable`, `let` and `call` (`callable`, `arguments`) where its kind has that shape
    (item 15).
    Each dialect's package exports its `install`.
11. **An import kind's names are read from its attributes**: `Kind.names(attributes)` in place of `names(record)`, so
    that a translator can tell which names an import it writes binds before it is written (a `Prelude`).
12. **A translation is a writer** of the target dialect's term, which its caller writes in a transaction, in a store
    holding the target dialect's install. Patterns name a kind by its branch's tag and read it as `Terms.form` does; a
    hole bound twice matches equal terms (`Terms.same`), since terms are nested values; `trace` pairs each source term
    with the writer of its translation, a term after the terms within it. With no sharing and no cycle, the memo and
    the cycle check go: an inlined let's value is translated once and written at every use. A message names a kind
    without its dialect's prefix ("Python call has no Basic counterpart", "Basic call 'entries' has no Matlab
    counterpart"), as the old kinds' names read.
13. **(Superseded in stage 3: the conversions of typed literals are deferred with domain inference.) A conversion names the domain it gives** (Ccpp's and SystemVerilog's typed literals back to Basic): the name it is
    registered under, or, when it has none, its own name (`uint32`, `bits12`), under which the translator registers it
    in Basic's `Domains` registry; a native's own domain is left unnamed, as `E.literal` leaves it. This writes to the
    process-wide registry until stage 3 makes domains objects that dialects define, for the user's review.
14. **The corpus holds every dialect's case again, in the old corpus's order** (`expression`, `python`, `matlab`,
    `excel`, `latex`, `domains`, `collections`, `ccpp`, `systemverilog`), in one store holding every install, with one
    `DIALECTS` map in the corpus naming the dialect that reads each case other than Basic's; CONF-04 validates each case
    in its dialect.
15. **Every dialect reuses the framework's kinds wherever the shape matches exactly** (the proposal, Decided,
    2026-10-30): `literal` (`value`, one of the five basic scalars; `domain`), `variable` (`name`, `domain`), `let`
    (`name`, `value`, `body`, `domain`) and `call` (`callable` by name, positional `arguments`, `domain`). A restriction
    of the dialect's on a reused kind is its `Kind`'s check, reported by validation (Latex's and SystemVerilog's writers
    write any value, as they did; Matlab's and Excel's raise `TypeError`, as they did). Kind by kind:
    - Matlab and Excel, as before: `literal` (no bytes: "a literal cannot hold a bytes", "an Excel literal cannot hold
      a bytes"), `variable`, `call`, and Excel's `let`.
    - Python: `python_constant` → `literal` (the same five scalars, no check), `python_name` → `variable` (its
      builtins the `Kind`'s ambient names, "a name must be an identifier" its check), `let` as before. `python_call`
      stays: its callee is a subterm, a term (`np.add` is an attribute of a name), where `call`'s `callable` is a name.
    - Latex: `latex_constant` → `literal` (no bytes, a new check, "a Latex literal cannot hold a bytes": the old
      schema took bytes without a word), `latex_symbol` → `variable`, `latex_function` → `call` (its `name` is now
      `callable`), `latex_where` → `let` (`name`, `value`, `body`, as a let's). Its `member`, `binary`, `unary` and
      `frac` stay: no framework kind has their shape.
    - Ccpp: `ccpp_identifier` → `variable`. `ccpp_constant` stays: it has C's `type` besides its `domain`.
    - SystemVerilog: `systemverilog_constant` → `literal` (no bool, no bytes, its check, whose message is now "a
      SystemVerilog literal cannot hold a bool", was "a constant cannot hold a bool"), `systemverilog_identifier` →
      `variable`. `systemverilog_vector` stays: its `value` is its bits, a str, with `signed` and `base`.

    So validation names the framework's kind where it named the dialect's: "variable 'x' is not bound" (was
    "python_name 'x'", "latex_symbol 'x'", "ccpp_identifier 'x'", "systemverilog_identifier 'x'"), "a variable needs a
    name", "a literal needs a value", and translation "Python literal b'\x00' has no Matlab counterpart" (was "Python
    constant"). A term of one of these kinds is the same value in each dialect that reuses it: Basic's `variable` is
    Python's name, so evaluating it in Python looks the name up, where it raised "Python has no kind 'variable'".

Settled in stage 3 (the proposal's "Stage 3's model", Decided, 1 to 6, and the user's answers on A, B and C; the
user's direction of 2026-10-30 on ownership, when the first build left dialects and domains as counted objects: "It's
not hard to add an ownership path to the schema", and "ah, schema *extension* is the preferred form", to refinement;
domains owned by their dialect through `Defines(dialect, name, domain)` is the user's Decided, 4. Each dialect a
singleton by name was the coordinating agent's proposal, built on that direction, which the user confirmed (2026-11-01):
"yes, each dialect has a singleton by name"):

16. **A dialect is a singleton of its own schema, a branch of the kind union `Expressions.Framework.Dialect`.** The
    coordinating agent's proposal was a reference object schema `Expressions.Framework.Dialect` of which each dialect
    is a singleton by name; mbse-schemas gives a schema one singleton (`OfObject.singleton`), so each dialect's install defines its own
    reference object schema, `Expressions.<Dialect>.Dialect`, singleton `Expressions.<Dialect>` (Basic's:
    `Expressions.Basic`), with the adjacencies `domains` and `operations`, and adds it to `Expressions.Framework.Dialect`
    by schema extension, as a branch named after the dialect (`basic`), as a dialect adds its kinds to `Term`; the
    relations' `dialect` links take that kind union. Each install writes them in the builders' fluent syntax (a
    helper, `Terms.dialect(txn, module)`, wrote them at first; removed in review, P-019).
    `HasDialect` and the module's `dialect` adjacency, in the first draft, are dropped: a dialect is found by its
    singleton's path (`store.Instances.Expressions.Basic`; P-015: concrete references are programmatic), and a
    domain or an operation by its path through the dialect (`basic.domains({"name": "uint8"})`).
17. **A dialect owns its domains: `Expressions.Framework.Defines(dialect, name, domain)`**, unique `[dialect, name]` and
    `[domain]`, the domain's adjacency `dialect` its owner, so a domain's path is its dialect's singleton then its name:
    snapshots write it, documents refer to it, and a document of a domain or a dialect reads back as the object the
    store holds. A domain is an `Expressions.Framework.Domain` (`kind`, a value of `Expressions.Framework.DomainKind`,
    whose branches Basic adds: `bool`, `integer` (`width`, `signed`, `overflow`), `ieee754` (`format`, `rounding`),
    `bits`, `bytes` (`width`), `unicode`, `ieee1164` (`width`), `enum` (`members`), `packed` (`codes`)).
18. **A packed domain links its enum and its representation through `Expressions.Basic.Packs(packed, domain,
    representation)`**, unique `[packed]`, the domain's adjacency `packs`: a value cannot hold a reference object, and
    with domains owned by their dialect, the link is to their paths.
19. **`Expressions.Framework.HasDomain(schema, domain)`, unique both ways**, between a domain's schema, a named
    `Schemas.OfAny` of the scalar it narrows, defined by the dialect's install in its module (`Expressions.Basic.uint8`,
    `Expressions.Basic.binary32`, ...), and its domain; `Schemas.OfAny` gains the extension adjacency `domain`. Basic
    defines `bool`, `int`, `float`, `str`, `bytes`, `uint8`, `binary32` and `std_logic`, written in fluent syntax by
    `Basic.define`; `Domains.read(domain)` gives a stored domain's data (`OfX.Data`), whose `contains`, `compare`,
    `fit` and `validate` stay, unused by evaluation until domain inference. *(`read` and the data classes superseded by
    item 124, domains as data's stage 2.)*
20. **A dialect names its operations: `Expressions.Framework.Operates(dialect, name, operation)`**, unique
    `[dialect, name]` and `[operation]`, owning nothing: an operation is a `Schemas.OfExpression` its module owns
    (`Schemas.Defines`), named `Expressions.Basic.<name>`, as mbse-schemas writes only named schema objects that data
    links. Its pattern's variables are its arguments, its `result` (an `OfAny`) its return: `Expressions.Basic.Number`
    (int or float), `Expressions.Basic.Ordered` (int, float, str, bytes), `Expressions.Basic.Collection` (a list or a
    mapping, containers of any value), a basic scalar, or an unrestricted `Schemas.OfAny`. `Defines` stays for domains.
21. **Arguments are positional.** mbse-schemas keeps a pattern's variables in their declared order, in the store and
    through a snapshot (its PAT-01 asserts "in order"; EXP-13 asserts `shl`'s `value, count` after a snapshot), so a
    call's arguments are the operation's variables in that order.
22. **A call to an operation Basic does not define is refused**: Basic's `call` kind is `closed` (`Terms.Kind.closed`),
    so validation reports "'contains' is not an operation Basic defines" whether or not `core` is asked, and evaluation
    raises `NotImplementedError` with that message. Validation reads Basic's vocabulary, `Domains.SIGNATURES`, whose
    names are the operations `Basic.install` writes as data (EXP-13 asserts they are the same, in order): a term built
    alone belongs to no store, so a check cannot read a store's dialect. Overloads are not modeled. (A table of the
    operations, `E.OPERATIONS`, that the install expanded into its builders, was removed in review: P-019.)
23. **The container constructors are framework kinds**: `list` (`elements`) and `mapping` (`entries`, a container of
    `Expressions.Framework.Pair`, `key` and `value` terms); a mapping's arguments are its pairs' terms in turn, and
    `make` writes them back in twos. Basic evaluates them to `Domains.Collection`s (an unknown key makes a mapping
    unknown; equal keys raise "a mapping's keys are distinct, got 'a' twice"), infers `list(T)` and `keyed(K, T)`.
    Spellings: Python's list and dict displays (rendered, parsed, evaluated), MATLAB's concatenation `[a, b]`, Excel's
    `VSTACK(a, b)` (a new function, 1 to 254 arguments); Latex, Ccpp and SystemVerilog refuse them by name ("Basic
    list has no Ccpp counterpart"). A new translator rule, `Elementwise(left_kind, right_kind, left_attributes,
    right_attributes, direction)`, translates a term of any number of arguments.
24. **`Terms.Dialect.domain_of` and `Kind.typed` stay, for what they still mean**: `domain_of` is the domain of a
    literal's value by the scalar it is written with, for `infer`; `typed` is the domain a kind's own attributes give
    it (C's `type` of a constant or a cast, SystemVerilog's vector), for C's and SystemVerilog's own evaluation. Neither
    reads a term's domain, which no term has.
25. **Typed values go**: `Domains.Value`, and C's and SystemVerilog's evaluators' acceptance of one as a variable's
    value; a variable's type is its value's. Ieee754's arithmetic, conversions and encodings stay (C and SystemVerilog
    use them; DOM-10, DOM-11 assert them directly).
26. **mbse-schemas limitation found, worked around by this model**: data owned by a schema object fails to write in
    mbse-schemas (`.owner(True)` on an adjacency of a domain to its schema, or of a dialect to its module): `Paths._steps`
    raises `AttributeError: '_ModuleData' object has no attribute '_schema'`. Owned by a dialect singleton instead, a
    domain has a path. Not fixed here (mbse-schemas is not edited by this stage).
27. **The corpus's `domains` case is Basic's dialect, one document**: the singleton with its operations (by their
    paths) and its domains, an enum and a domain packing it into `uint8` added. The `expression` case's extension
    operation `contains` became `in(b"\x00\xff", list("x", True))`, since a call Basic does not define is now invalid,
    and the `collections` case gained a mapping.
28. **Other dialects' operations as data are a follow-up**: each has its singleton, empty; their vocabularies
    (`Domains.CALLS`, `FUNCTIONS`, `BINARY`, ...) stay code.
29. **An mbse-schemas failure that depends on the runtime, observed, not diagnosed**: under `coverage run` in a
    Jupyter kernel, reading a store snapshot (into a store with the same installs) after documents of owned domains and
    of their dialect had been read back into the source store failed, every time, with `ValueError: link '' is not set`
    (`Proxies._EntryBuilder.build`), and under `python -X dev` writing `Basic.define` failed with
    `DecodeError: $.integer[""]: the value object has no property ''`; neither happens outside those runtimes, under
    other hash seeds or with forced garbage collection, so it looks like memory-layout dependence (an `id()`-keyed
    cache) in mbse-schemas. *Resolved by mbse-schemas 0.26.5*: the Python store told the schema objects it held when a
    transaction began by their `id()`s, and an unnamed one collected while the transaction was open could give its
    `id()` to one the transaction made, whose updates then waited for the commit and, written then, undid what was
    written in between; it now numbers them, as the TypeScript store did (mbse-schemas TXN-15, F16). DOM-05 takes the
    snapshot after reading the documents back again, as first written.

## Settled in the complete dialects' stage 2, for the user's review

Built as the user decided, the decisions now recorded in mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided) (its questions 1, 3, 4, 7 and 9, and the rename of
Basic) and [CAP-233: literals of any value](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-233.md#decided) (the literal's two decisions) and as the brief for stage 2 asked; each choice below is where they were silent.

30. **A dialect's `Term` is recognized by its name.** A subterm is a property whose schema is a union named
    `Expressions.<Dialect>.Term`, `Expressions.Framework.Term` among them; so is a container's element (variadic
    arguments) and a pair's member. `Terms.is_term` and `Terms.term` accept a value of either. (Revised 2026-11-03, as
    the proposal's Decided, 1, was revised: a dialect's value union of its kinds is its `Term`, first built as
    `Expressions.<Dialect>.Expression`.)
31. **A `Terms.Dialect`'s branch and `Term` are derived from its name**: `tag`, its name in lowercase (`python3`, `c`,
    `cpp`), and `union`, `Expressions.<name>.Term`. A dialect that extends another (`extends`) has its base's tag
    and union: its kinds are added to the base's union by schema extension (FRM-10).
32. **Reading through two levels.** `Terms.kind_of(term)` reads through `Term`'s branch to the kind (raising "a term
    holds no dialect" where `Term` holds none, and "a term holds no kind" where a dialect's `Term` holds none);
    `Terms.dialect_of(term)` is new, the name of the term's dialect's `Term`; `Terms.same` compares dialects too, so
    Patterns' `variable x` is not Python3's.
33. **A writer knows its dialect.** `Terms.Writer(write, dialect)`: where it is given a value of `Term`, it selects its
    dialect's branch, then calls `write` with that dialect's `Term`; elsewhere it writes in the union it is given (a
    shared kind's writer may write into any union listing the kind). Each dialect's `Writer` passes its tag (Latex
    gains a `Writer` class for this). `Dialect.spec(callable)` gives a writer of that dialect, so a callable is given
    that dialect's `Term`; `Terms.spec(callable)` with no dialect is given what is written (`Term`'s own union). A copy
    of a term value finds `Term`'s branch by the name of the value's union.
34. **A dialect reads only its own terms**, the constraint decision 4 has validation keep: `Dialect.kind` and
    `validate` refuse a term of another dialect's `Term`, "a Patterns variable is not a Python3 term" (an article before
    a capitalized name is chosen by its letter, "an Excel call"). Evaluation, translation and printing read terms
    through it, so they refuse it too; a printer folds bottom-up, so it names the first such term it reads, the
    deepest. So a term of a shared kind is no longer the same value in each dialect that reuses it (as item 15 had it):
    Patterns' call in a Python3 or Excel expression is refused.
35. *(Superseded 2026-11-03, as the user decided, mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided), revised: "Framework.Term ->
    Dialects.C.Term / Framework.Term -> Dialects.Cpp.Term".)* ~~C's and C++'s shared kinds: each kind defined once,
    `Expressions.C.<Kind>`, by C's install, listed by both unions, its subterms of `Expressions.Framework.Term`.~~ Now
    **C and C++ each define the kinds they share**: `Expressions.C.<Kind>` by C's install, its properties holding
    `Expressions.C.Term`, and `Expressions.Cpp.<Kind>` by Cpp's, holding `Expressions.Cpp.Term`; each install stands
    alone (superseded 2026-11-06 where a dialect uses another's kinds of domain: its install then depends on
    theirs, mbse-basis [CAP-097: value domains of published standards](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-097.md#decided), A). The code that reads and writes them is still shared: `C.Expressions.kinds(standards)`,
    `C.Expressions.Writers(dialect, writer)` (C's and Cpp's writer functions), `C.Evaluators.interpreter(dialect)`,
    `C.Text.text(expression, dialect)`; Cpp's `Domains` is C's. Today C++ has kinds of exactly C's shapes.
36. **Standards as data: `Terms.Kind.standards`**, the standards of its dialect's language that have the kind, as
    mbse-programs' `SINCE` records them per kind: `C.STANDARDS = ("C11", "C17", "C23")` and `Cpp.STANDARDS = ("C++17",
    "C++20", "C++23")`, published names, on every C and C++ kind (all of today's are in every standard); the kinds of
    invalid syntax and other dialects' kinds record none. Nothing reads it yet: whether a construct is in a standard is
    a constraint (decision 3), to come.
37. **Translators.** Modules renamed (`Patterns_Python3`, `Patterns_C`, `Python3_Matlab`, ...); Patterns <-> C's rules
    are `Patterns_C.RULES`, which `Patterns_Cpp` applies to C++ (13 translators). There is no translator between C and
    Cpp. The patterns' class for the C family is `CFamily` (`C` is a hole's name). A message names a kind by its tag,
    which is now plain (the prefix-stripping `_label` goes).
38. **The literal as a domain representation**: `value`, an unrestricted `Schemas.OfAny` (written with its schema, one
    level: `{"int": 1}`, `{"str": "x"}`); `text`, a `Schemas.OfStr`; `problems`, a container of `Schemas.OfStr` by
    int index. Validation reports each of `problems`, and "a literal needs a value" only where it has none and no
    problem. Printers write `text` where present (its precedence read from a leading `-`), else the value's default
    spelling. Translation matches a literal by its value alone, its spelling dropped; one with no value has no
    counterpart. `Dialect.make` writes a container attribute (`problems`) as a container; TypeScript's `sameNative`
    compares such containers element by element, as Python compares tuples. The writers (`literal`, `constant`) write no
    spelling; a spelling is written through the builders (FRM, DIA-18, the corpus). Evaluation reads `value`, as before.
39. **Python's `FromText` writes no spelling**: the parsers that keep a literal's spelling are mbse-programs' (decision
    6); `FromText` stays as it was.
40. **`error` and `missing`.** `Expressions.Framework.Error` (`text`, the source it spans as written; `terms`, the terms
    recovered within it, a container of `Term`) and `Expressions.Framework.Missing` (`kind`, the kind the parser expected,
    as it names it), listed by every dialect's `Term`. Their role is `Terms.INVALID`; every `Terms.Dialect` reads them
    (`Terms.INVALID_KINDS`), and a dialect declaring `error` or `missing` itself is refused ("which the framework has").
    Validation reports "invalid syntax 'text'" (or "invalid syntax") and "missing kind" (or "missing a term"), without
    validating the recovered terms. Evaluation raises `ValueError` "Python3 error is not evaluated" (SystemVerilog's
    evaluator validates first: "cannot evaluate an invalid expression: invalid syntax ..."). Every printer writes an
    error as its text and a missing term as nothing (`Terms.invalid_text`), and refuses an error with no text by name
    ("Python3 error has no text to print"). No translator has a rule for them: "Python3 error has no Matlab counterpart".
41. **A union of one branch: resolved by mbse-schemas 0.26.6.** `Term` has no branch until a dialect is installed, and
    mbse-schemas 0.26.5 reported a union of one branch ("a union needs at least two branches"), so in a store holding
    one dialect `Term`, every schema holding it and every expression failed validation as data. The user decided
    (2026-11-03): "yes, you may relax the one-arm union rule"; mbse-schemas 0.26.6 allows one, and is pinned. EXP-05
    asserts that a store holding Patterns alone validates, its schemas and its expressions; the second dialects the
    suites installed only for the old rule (EXP's and VIS's) are gone.
42. **Renames, no aliases**: the modules (`Dialects.Patterns`, `Dialects.Python3`, `Dialects.C`, `Dialects.Cpp`), schemas
    (`Expressions.Patterns.*`, `Expressions.Python3.*`, `Expressions.C.*`, `Expressions.Cpp.*`), singletons and their `Expressions.Framework.Dialect`
    branches (`patterns`, `python3`, `c`, `cpp`), install uids (`mbse.Expressions.Patterns/1`, ...), and Deno's import
    map. SystemVerilog's `PREFIX` and `kind_of`, which stripped the prefix, go. The installs are written plainly in the
    builders' fluent syntax: Python3's and SystemVerilog's loops and tables of kinds go.
43. **The corpus** gains `cpp` (the `c` case's expression in C++'s own kinds) and `invalid` (a Python3 term with an error, a missing
    operand and literals with their spelling, one with a problem and no value, whose problems CONF-04 asserts);
    `python` and `ccpp` are `python3` and `c`.
44. **Tests**: FRM-11 (invalid syntax in every dialect), FRM-12 (a dialect's own terms; C and C++ and their standards)
    and DIA-18 (a literal's spelling in every printer) are added, in both languages; none is retired. EXP's store installs
    Python3 beside Patterns (item 41).
45. **Tutorial 7's labels** are realigned for "Patterns" and "Python3"; the outputs are re-executed.
46. **Each dialect's holder, `Expressions.<Dialect>.Expression`: resolved by mbse-schemas 0.26.7.** A reference object
    refining `Expressions.Framework.Expression` (`.refines([...])`) and narrowing its `root` to the dialect's `Term`
    (the proposal's Decided, 1, revised 2026-11-03). Against mbse-schemas 0.26.5, a refinement redeclaring `root` as a
    branch's schema of the base's union failed validation ("property 'root' cannot be confirmed to narrow the refined
    schema's"), and one written `.refines([...]).properties({...})` lost its redeclared member to the base's. The user
    chose (2026-11-03) that a refinement may narrow an inherited member from a union to one of its branches' schemas, and
    that `.refines(...)` in either order keeps a redeclared member; mbse-schemas 0.26.7 does both, and is pinned. Each
    install writes its holder in plain fluent builder syntax,
    `_.Expression.name("Expressions.<Dialect>.Expression").ref(True).refines([Framework.Expression]).properties({"root":
    _.Term})`. `Expressions.Framework.Expression` keeps `root` holding `Expressions.Framework.Term`, and `HasRoot`, which
    links it, links every dialect's holder. FRM-04 asserts each holder validates, narrows `root`, holds only its
    dialect's terms, round-trips through JSON, prints as its root and is linked by `HasRoot`; EXP-07 links, validates
    and evaluates Patterns'; TRN-02 writes each translation into the target dialect's holder and translates it back.
47. **An expression is recognized by refinement: `Terms.is_expression(schema)`** (`isExpression`), true of
    `Expressions.Framework.Expression` and of any schema refining it, as each holder does. `Terms.term` reads a
    holder's `root` as it reads the framework's, so the writers, readers, evaluators, validators, translators and
    printers, which read an expression through `Terms.term`, take a dialect's holder or any `Framework.Expression`
    unchanged.
48. **A holder's root is written by its dialect's writers, or through its dialect's spec.** A writer of the dialect
    (`person.age.ge(18)`, a translator's result) writes into the holder's `root`, its dialect's `Term`, directly. A term
    value of `Expressions.Framework.Term` is not a value of the dialect's `Term`, so mbse-schemas refuses it ("property
    'root' takes a union value or a Spec"); it is written as `dialect.spec(term)`, which copies its dialect's branch.
    A term of another dialect is refused there by mbse-schemas, as not a member of the union.
    So a holder's `Terms.term` is a value of the dialect's `Term`, and is serialized with that schema
    (`JSON.ToJSON(store)(store.registered("Expressions.Patterns.Term"), Terms.term(holder))`), as the skill shows.
49. **A translation writes the target dialect's holder by its caller**: a translator's `forward` and `backward` give a
    writer, as before (item 37), and the caller writes it where it wants it, the target's holder among them,
    `store.Expressions.Python3.Expression(lambda e: e.root(translator.forward(expression)))`. Translators take no store
    and write no holder themselves.

## Settled in stage 3 (Python3), for the user's review

Built as the user decided, the decisions now recorded in mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided) (its questions 2, 5, 6 and 8),
[CAP-227: the Python3 expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-227.md#decided) (the subscript's) and
[CAP-233: literals of any value](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-233.md#decided) (the literal's) and as the brief for stage 3 asked; each choice below is where they were silent.

50. **Kinds, named and shaped as mbse-programs has them.** Each of `ast`'s expression kinds is a kind of
    `Expressions.Python3.Term`, its schema `Expressions.Python3.<Name>` with mbse-programs' properties in source order
    (`mbse-programs/python3/mbse/Programs/Python/Syntax.py`), its tag the name lowercased: `literal`, `constant`,
    `variable`, `concatenatedstring`, `joinedstr`, `templatestr`, `parenthesized`, `tuple`, `list`, `set`, `dict`,
    `listcomp`, `setcomp`, `dictcomp`, `generatorexp`, `yield`, `yieldfrom`, `attribute`, `subscript`, `slice`, `call`,
    `starred`, `await`, `unaryop`, `binop`, `compare`, `boolop`, `namedexpr`, `ifexp`, `lambda`; with the extensions
    `let`, `import` and `importfrom` and the framework's `error` and `missing`. An identifier is a `str` where
    mbse-programs has an `Identifier` (or `DottedName`) node, and the expression context (`ctx`) is not represented, as
    there. Renamed with their shapes: a call's `function` and `arguments` are `func` and `args`; an operator property
    `operator` is `op`; `ifexp`'s properties are `body`, `test`, `orelse`, in source order (its writer keeps
    `ifexp(test, body, orelse)`); the tag `generator` is `generatorexp`. Replaced: `subscript` (a `str` key) and `index`
    by one `subscript` (`value`, `slice`); `generator` (one `for` over a name) by `generatorexp` of `comprehension`s;
    `compare` of one operator by a chain; `boolop` of two operands by one of n `values`; a call without keywords by one
    with `keywords`.
51. **mbse-programs' shapes where they differ from `ast`'s**: a comparison chain is `left` and `comparisons`, each a
    `comparison` (`op`, `comparator`), not `ast`'s parallel `ops` and `comparators` (the brief's parenthetical), and a
    dict display is `items`, each a `dictitem` (`key`, `value`, without a key for `**value`), not `keys` and `values`:
    the decision is mbse-programs' kinds, names and shapes (the proposal's Decided, 2).
52. **The framework's kinds reused where the shape matches**: `variable` for `Name` (`ast`'s `id` is its `name`),
    `list` for `List` (`elts` is its `elements`, whose schema holds any dialect's term: that it holds Python3's is a
    constraint, decision 4), and `let`, an extension. Not reused: `mapping` for `Dict`, since a dict's item may have no
    key (`**m`), which a framework pair must have; Python3's own `dict` replaces `mapping` in its `Term`, and Patterns'
    `mapping` translates to it (`Elementwise("mapping", "dict")`). `call` stays Python3's own: its callee is a term.
53. **Constants: two kinds, divided by what a schema holds.** A basic scalar (`bool`, `int`, `float`, `str`,
    `bytes`) is a `literal`, `Expressions.Python3.Literal`, which refines the framework's `literal` (mbse-basis
    CAP-167's `Schemas.Refines`: an instance of it is an instance of the framework's), so it keeps `value`, `text` and
    `problems` and adds what its text encodes (PRI-023): `prefix` (a string's or bytes', as written: `rb`, `R`, `u`),
    `quote` (one of Python's four), `base` (an int's: 2, 8, 10 or 16) and `separators` (whether `_` groups its digits).
    What no schema holds is Python3's own `constant` (`Expressions.Python3.Constant`): `singleton`, `None` or `...`, or a
    complex number's `real` and `imag`, with `text`, `problems` and `separators`; exactly one of a singleton or a
    complex number (validation). `P.constant(value, text=None)` writes either, by the value; TypeScript writes `null`,
    `P.ELLIPSIS` and `new P.Complex(real, imag)` (a deliberate difference). What a text also spells (an exponent, `0X`
    against `0x`, `J` against `j`) is in `text` alone. A literal's attributes that spell it are its `Kind.spelling`,
    which translation drops (item 38).
54. **A lambda's body is a term.** It is an expression in Python, so `lambda` holds it as a subterm; the decision
    that "a body is not part of the term" (the proposal's Decided, 5) is read as concerning statement bodies (a
    function's, a class's), which are mbse-programs' owned reference objects. For the user's review.
55. **Concrete syntax kept**: `parenthesized` (`value`), which writers write and printers print as written, and which
    `FromText` writes none of, since `ast` keeps no parentheses (printing parenthesizes by precedence); and
    `concatenatedstring` (`values`, at least two), which `FromText` writes for adjacent string literals, found by
    tokenizing their source, each read alone.
56. **Extensions**: `let`, `import` and `importfrom`, listed in `EXTENSIONS`, record no standard. `FromText` reads
    `(lambda name: body)(value)`, a lambda of one positional parameter and no default called with one positional
    argument and no keyword, as a `let`, the idiom the extension writes, so that what evaluated keeps evaluating; any
    other call of a lambda is a `call` of a `lambda`.
57. **Standards as data**: `STANDARDS` names Python 3.0 to 3.15 (`Python 3.0`, ... `Python 3.15`), and each kind's
    `Kind.standards` the versions from the one it arrived in (`namedexpr` 3.8, `await` 3.5, `yieldfrom` 3.3,
    `joinedstr` 3.6, `templatestr` 3.14). A feature within a kind (`@` 3.5, positional-only parameters and debug fields
    3.8, a starred index 3.11, unpacking in comprehensions 3.15, `async for` in a comprehension 3.6) is not recorded:
    whether a term is in a version is a constraint, to come, as for C's.
58. **Helpers, read as parts.** A value object a kind holds that is not a term and not a pair of terms (a `keyword`, a
    `comparison`, a `comprehension`, an `arguments` and its `arg`s, an f-string's `stringtext`, `formattedvalue`,
    `interpolation` and `formatspec`), or a container of them, or of a union of them, is a helper. `Terms.form` reads
    each as a `Terms.Part` among the attributes (`kind`, its own `attributes`, `size`, how many of the term's arguments
    are its terms), a container of them as a tuple (an array in TypeScript), and its terms among the arguments, after
    the kind's subterms and variadic arguments; `Dialect.make` writes them back, so translation patterns match a helper's
    structure as attributes (`comparisons=(Part("comparison", {"op": "in"}, 1),)`). `Terms._parts` keeps its shape, a
    helper property among the attributes, and `Terms._helpers(schema)` names them. A `dictitem` holds only terms, so it
    is read as a mapping's pair is. The unions of f-string parts are ours, `Expressions.Python3.JoinedStrValue`
    (`stringtext` or `formattedvalue`) and `Expressions.Python3.TemplateStrValue` (`stringtext` or `interpolation`); a
    format spec's values are `JoinedStrValue`, as `ast` writes `FormattedValue` in a t-string's format spec too.
59. **What a kind's role does not say, its `Kind` declares**: `optional`, the subterms that may be empty, by path (`lower`,
    `key`, `generators.target`, `args.args.default_value`), where validation would report "needs"; `scopes(record)`,
    the names each argument has bound; `operators(attributes)` and `result(attributes, domains)` for a chain, whose
    operators are each checked against the vocabulary when the core is asked for and whose domain is its links'
    results; `unfold(form)`, an equivalent form translation reads (item 63); and `spelling` (item 53). Validation labels
    a helper's argument by its path (`keywords 0 value: variable 'x' is not bound`).
60. **What each kind binds**: a comprehension's `for` clause binds its target's names (a name's, through tuples, lists,
    starred and parenthesized targets; an attribute or a subscript target binds none) within its own target, its
    conditions, the later clauses and the element, and its iterable sees the earlier clauses' alone; a lambda binds its
    parameters within its body, its defaults the scope's. A named expression binds its target within itself only: in
    Python it binds the name in the enclosing scope, which a term does not model, so a later use of the name is the
    caller's to bind. For the user's review.
61. **Vocabulary**: `is`, `is not` and `@` are core operators (any two values; `@`'s result not known statically),
    and `and` and `or` take any number of values (`Domains.Either(-1)`).
62. **Evaluation stays shallow** (the proposal's Decided, 8): `Evaluators.EVALUATED` names the kinds evaluated today,
    in their complete shapes: a chain evaluates as Python's (each operand once, the first false link deciding), `and`
    and `or` of n values, a call of positional arguments, a subscript, a generator expression of any number of `for`
    clauses over names; any other kind raises `NotImplementedError`, "Python3 lambda is not evaluated" (the
    interpreter's new `evaluated`), and so does what an evaluated kind holds beyond that, by name: "Python3 keyword is
    not evaluated", "Python3 dict's ** item is not evaluated", "Python3 async comprehension is not evaluated", "Python3
    tuple target is not evaluated", and an operator its vocabulary has but no implementation, "Python3 binop '@' is not
    evaluated", "Python3 compare 'is' is not evaluated" (where the vocabulary is open: a closed one's message stays).
    Python3's `constant` is refused as any new kind is.
63. **Translators keep what they translate.** Their patterns follow the new shapes (`compares` for a one-link chain,
    `op` for operators, a generator expression of one `for` clause over a name, `ifexp` by its source order). A chain of
    several links and `and` or `or` of more than two values, which `FromText` now reads, have no rule of their own:
    `Kind.unfold` reads a chain as the `and` of its links, its middle operands written in each (evaluated twice where
    Python evaluates them once: translation keeps the form), and n values as two, nested, so that reading
    `2.0 <= c <= 8.0` into Patterns translates as it did. Patterns' nested `and`s are Python3's nested `boolop`s, printed
    with their parentheses (`(a and b) and c`), as `ast.unparse` writes them, since a nested `boolop` is not one of n
    values. A translation's free names over a kind with `scopes` count the names it binds too, which only a prelude's
    test reads.
64. **Printing**: Python's precedence, from a yield and a named expression (parenthesized wherever an expression is
    an element or an operand, and at the root) through lambda and the conditional to `await` and the primaries; a
    tuple in parentheses but as a subscript's index or a comprehension's target; a generator expression, a call's only
    argument, without its own parentheses; an int's attribute as `(1).real`; a field of an f-string as its `text` where
    it has one, else its value (and `=` for a debug field); a complex number as Python's `repr` writes it.
65. **`FromText` reads every `ast` kind, keeping literal spellings**: a literal's text is its source segment, with what
    it encodes; adjacent strings are a `concatenatedstring`; an f-string's or a t-string's text between its fields is
    read as written from the source between the fields `ast` locates, and each field's expression, conversion and debug
    `=` from its text, as Python 3.12 and later locate them (earlier, `ast` locates an f-string's parts less exactly).
    It refuses only what is not an expression or an import before it.
66. **Completeness as data**: `grammars/python3-ast.json` lists each node of `ast` an expression is (`expr`, and
    `slice` before 3.9) or holds (its helpers, operators and contexts), 3.0 to 3.15, with `since` and `until`, each
    mapped to Python3's kinds, to a helper, to an operator of a kind's vocabulary, or listed as not an expression with
    its reason; `concrete` names `parenthesized`. DIA-20 asserts it in both languages, and, in Python, against the
    running interpreter's `ast`.
67. **The writers** (Decided, 10): `constant(value, text)`; `subscript(value, slice)`, `slice_`, `tuple_`, `set_`,
    `starred`; `call(func, *args)`, `keyword(arg, value)` among the arguments; `compare(op, left, right, *(op,
    comparator))`, `comparison`; `boolop(op, *values)`; `generatorexp`, `listcomp`, `setcomp`, `dictcomp`, each of
    `comprehension(target, iter, ifs, is_async)`; `lambda_(body, args, posonlyargs, vararg, kwonlyargs, kwarg)` (an
    options object in TypeScript) of `arg`s or names; `namedexpr`, `await_`, `yield_`, `yieldfrom`; `joinedstr(values,
    prefix, quote)` and `templatestr` of text and `formattedvalue` or `interpolation`; `concatenatedstring`,
    `parenthesized`; a helper's writer is a `Python3.Expressions.Helper`. `index` and `generator` are gone.
68. **Tests**: FRM-02, FRM-04, FRM-05, FRM-12, DIA-01, DIA-02, TRN-05, TRN-10 and TRN-14 are adjusted under their IDs
    (FRM's Python3 sample holds every kind); DIA-19 (the new kinds: literals' encoded properties, f-strings as
    written, each kind's checks and bindings) and DIA-20 (completeness against `ast`) are added in both languages;
    none is retired. The corpus's `python3` case holds every kind and a spelled literal; `invalid` writes `op`. No
    tutorial's output changed.
69. **Found**: the sibling mbse-schemas checkout is 0.26.8, newer than the pinned 0.26.7, which `uv run` writes into
    `python3/uv.lock`; the lock's change is not committed, and nothing here needs 0.26.8.

## Settled in stage 4 (TypeScript5), for the user's review

Built as the user decided, the decisions now recorded in mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided) (its questions 2, 5, 6, 8 and 9),
[CAP-233: literals of any value](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-233.md#decided) (the literal's) and
[CAP-228: the TypeScript5 expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-228.md#decided) (the sublanguage unions' decision of 2026-11-03:
"(b) as you recommended", "yes, stay `Identifier` terms") and as the brief for stage 4 asked; each choice below is where they were silent.

70. **Kinds, named and shaped as mbse-programs has them**, which is as typescript-estree has them
    (`mbse-programs/python3/mbse/Programs/TypeScript/Syntax.py`): each a value object `Expressions.TypeScript5.<Name>`
    with mbse-programs' properties in source order (`isAsync` for estree's `async`, `propertyKind` for its `kind`), its
    tag the name lowercased. `Expressions.TypeScript5.Term` has 46 branches: mbse-programs' 35 expression kinds
    (`identifier`, `privateidentifier`, `literal`, `templateliteral`, `taggedtemplateexpression`, `thisexpression`,
    `super`, `parenthesizedexpression`, `arrayexpression`, `objectexpression`, `functionexpression`,
    `arrowfunctionexpression`, `classexpression`, `metaproperty`, `memberexpression`, `callexpression`,
    `chainexpression`, `newexpression`, `importexpression`, `updateexpression`, `unaryexpression`, `awaitexpression`,
    `binaryexpression`, `logicalexpression`, `conditionalexpression`, `assignmentexpression`, `sequenceexpression`,
    `yieldexpression`, `tsasexpression`, `tssatisfiesexpression`, `tstypeassertion`, `tsnonnullexpression`,
    `tsinstantiationexpression`, `jsxelement`, `jsxfragment`), TypeScript5's `constant` (item 74), the helpers an
    expression's place holds beside expressions (`spreadelement`, `elision`, `property`, `jsxemptyexpression`,
    `tsemptybodyfunctionexpression`: item 72), the patterns an expression's place holds (`arraypattern`,
    `objectpattern`, `assignmentpattern`: item 71), and the framework's `error` and `missing`.
71. **Sublanguages, each a union of its own, a schema a branch of the union of every subterm it may be** (as the user
    decided, (b): mbse-basis [CAP-228: the TypeScript5 expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-228.md#decided)). `Expressions.TypeScript5.Pattern` (14 branches): the four patterns (`arraypattern`,
    `objectpattern`, `assignmentpattern`, `restelement`), the terms a target may be (`identifier`,
    `memberexpression`, `parenthesizedexpression`, `tsasexpression`, `tssatisfiesexpression`, `tstypeassertion`,
    `tsnonnullexpression`), and what an object or array pattern or a parameter list holds beside them (`property`,
    `elision`, `tsparameterproperty`); it is held by a function's, an arrow's, a method signature's, a function
    type's and an index signature's parameters, and an assignment's `left`. `Expressions.TypeScript5.Type` (43
    branches): mbse-programs' 37 type nodes (typescript-estree's 36 and `tsparenthesizedtype`), and the terms a type
    holds (`identifier`, `thisexpression`, `literal`, `unaryexpression`, `templateliteral`, `objectexpression`); held
    by `as`, `satisfies` and `<T>x`, type annotations, type arguments and parameters' constraints and defaults. The
    other way, for review: `Term` lists `arraypattern`, `objectpattern` and `assignmentpattern`, as typescript-estree's
    `Expression` lists the first two and its `Property.value` the third, since one `property` serves an object and an
    object pattern, its `value` holding `Term`; so `ParenthesizedExpression.expression`, mbse-programs' `Expression |
    Pattern`, holds `Term`. `error` and `missing` are `Term`'s alone: invalid syntax within a type or a pattern has no
    branch yet (for review).
72. **Helpers an expression's place mixes with expressions are `Term`'s kinds**: `spreadelement` and `elision` (an
    array's and a call's elements), `property` (an object's), `jsxemptyexpression` (a JSX container's `{}`) and
    `tsemptybodyfunctionexpression` (a method's value without a body), as Python3's `starred` is, so that an array,
    a call, an object and a container hold a container of `Term`. The others are helpers, read as `Terms.Part`s
    (item 58): `templateelement`, `decorator`, `tstypeannotation`, `tstypeparameter`, the parameter declarations
    and instantiations, `tsclassimplements`, the signatures, `comment`, and JSX's names, attributes, children,
    containers and opening and closing elements. Unions of helpers are named after typescript-estree's types where it
    names them (`TypeElement`, `JSXTagNameExpression`, `JSXChild`), else ours (`JSXAttributeName`,
    `JSXAttributeValue`, `JSXAttributeItem`). An object type's members keep comments (`comment`), as mbse-programs
    keeps them. The framework now reads a union of value objects, pairs among them (a branch of terms alone, such as
    `Pattern`'s `parenthesizedexpression`), as a helper (`Terms._is_helper`); before, such a union was an attribute.
73. **The framework's kinds reused where the shape matches exactly**: `arrayexpression` is the framework's `list`
    (`elements`, each any dialect's term: that it holds TypeScript5's is a constraint, decision 4). Not reused:
    `variable` for `Identifier`, which has `decorators`, `optional` and `typeAnnotation`; `call`, whose callee is a
    term; `mapping`, an object's members being properties, spreads and methods; `let`, which TypeScript has no
    expression of.
74. **Literals: two kinds, divided by what a schema holds** (as Python3's, item 53). A boolean, a number, a bigint and a
    string are a `literal`, `Expressions.TypeScript5.Literal`, refining the framework's: a number's value is a float
    (binary64, as JavaScript's numbers are) and a bigint's an int, so the `n` suffix is the value's type, not an
    attribute; it adds what its text encodes, `quote` (`'` or `"`), `base` (2, 8, 10 or 16) and `separators`. `null`
    and a regular expression have no schema: TypeScript5's own `constant` holds `null` (`singleton`) or a regular
    expression (`pattern` and `flags`, each as written), with `text` and `problems`, exactly one of them
    (validation); a regular expression is not a kind of its own, as mbse-programs has none. `undefined` is an
    `identifier`, as in TypeScript.
75. **A body of statements is absent** (the proposal's Decided, 5, "(i)"): `functionexpression`,
    `classexpression` and `tsemptybodyfunctionexpression` have no body property, and an arrow's `body` subterm, optional,
    holds an expression body as a term, as Python3's lambda's (item 54), and is absent for a block. A printer writes an
    absent body `{}`, where mbse-programs writes the statements it relates; a class's members are its body's.
    Superseded for TypeScript5 by the user's rule that a crossover is a property of the term (mbse-programs' port,
    Stage 3): a function's and an arrow's block is its `block`, a class's members its `classBody`, of the open unions
    `Expressions.TypeScript.TypeScript5.Block` and `ClassBody`, which mbse-programs extends; printed `{}` here.
76. **Concrete syntax kept**: `parenthesizedexpression` and `tsparenthesizedtype`, written and printed as written; an
    array's hole is an `elision`, as mbse-programs has it (typescript-estree writes `null`). An empty value object
    held as a property (a fragment's opening and closing, an empty template) read back absent in mbse-schemas 0.26.8;
    resolved by 0.26.9 (EMB-13), which stores it present and empty, distinct from absent, so each is held and printed
    as written (DIA-21 asserts the round trip).
77. **Roles**: `identifier` is a lexical reference; `privateidentifier`, `thisexpression` and `super` references
    resolved by no scope; `literal` and `constant` literals; every other kind an application, whose operator, where it
    has one, is its `operator` property, its vocabulary mbse-programs' operators (`Domains.UNARY`, `UPDATE`,
    `BINARY`, `LOGICAL`, `ASSIGNMENT`, not closed, as Python3's); a printer refuses an operator outside a binary
    one's ("TypeScript5 binaryexpression has no operator '<>'"). A kind requires what its printer needs: an operator,
    a tagged template's `quasi`, a meta property's names, an assignment's `left`, the type of `as`, `satisfies` and
    `<T>x`, an instantiation's type arguments, an element's opening.
78. **What each kind binds**: a function's, an arrow's and an empty body's parameters, everything within it (their
    defaults among it: in TypeScript a default sees the parameters before it); a member's property and a key, not
    computed, are names rather than references, a property signature's and a method signature's within a type
    included; an identifier a type or a pattern holds is a part, not a term, so names no reference.
79. **Checks within helpers**: mbse-programs' checks (a name an identifier, one more quasi than expressions or types,
    a union or an intersection of two types, a type parameter declaration of one, a sequence of two) apply to a kind's
    helpers too, its types and patterns among them, which the framework's validation does not read within a helper.
    `TypeScript5.Expressions.tree(term)` reads a term with its helpers nested (`Node`: `kind`, `attributes`, `subterms`,
    `many`, `helpers`), as the printer and the checks read it, and `binding_names` (`bindingNames`) gives the names a
    pattern binds.
80. **Standards as data**: `STANDARDS` names TypeScript 5.0 to 5.9; every kind is older than 5.0, so each kind's
    `Kind.standards` is all of them; JSX's kinds (`EXTENSIONS`: `jsxelement`, `jsxfragment`, `jsxemptyexpression`)
    record none, an extension outside every version. A feature within a kind (`import.defer` 5.9, an import's options
    5.3, a `const` type parameter 5.0) is not recorded: whether a term is in a version is a constraint, to come.
81. **No writers**: TypeScript5's terms are written through the builders (PRI-019), in tests, the corpus and the
    skill; `DIALECT.spec(native)` writes a native value as a `literal` (a bytes has none), which `Dialect.make` needs.
82. **Evaluation stays shallow** (the proposal's Decided, 8): the framework's interpreter evaluates a literal by its
    role, which falls out of it (`Evaluators.EVALUATED`, `literal` alone); every other kind, `constant` among them, is
    refused by name, "TypeScript5 binaryexpression is not evaluated". No translator (Decided, 9).
83. **Printing**: `Text.ToText` ports mbse-programs' printer for expressions, patterns, types and JSX, byte-identical in
    both languages: its precedence, `??` beside `||` and `&&`, an arrow's object body, a `new`'s callee that calls, a
    number's member, a negative value's `**` (`(-5n) ** 1`), and the root parenthesized where an expression statement
    would start with `{`, `function`, `class` or `let [`. A literal with no `text` is written in its value's default
    spelling: a number as JavaScript's `String(number)` (`Text.number`, written in Python to match), a bigint with its
    `n`, a string in its `quote` or `"` with its escapes (`Text.string`: a backslash, the quote, `\b \f \n \r \t \v`,
    the other C0 controls and DEL as `\xHH`, the line and paragraph separators as `\uHHHH`). An arrow's lone
    unconstrained type parameter is written `<T,>`, as mbse-programs writes it for a `.tsx` file, so the text reads
    alike in both; an object type with comments is written one member a line.
84. **Completeness as data**: `grammars/typescript5-estree.json` lists typescript-estree's 168 node types
    (@typescript-eslint/types 8.71.0, TypeScript 5.9.3), each mapped to `Term`'s kinds, `Type`'s and `Pattern`'s
    branches (several at once where a schema is in several unions), a helper, or listed as not an expression with its
    reason; `concrete` names what typescript-estree does not keep. DIA-23 asserts it in both languages; no test reads
    typescript-estree itself, which neither implementation depends on.
85. **Tests**: FRM-01 to FRM-12 hold TypeScript5 with every dialect (its sample of every kind, written through the
    builders, printed in FRM-11); DIA-18 its literal's spelling; DIA-21 (its unions, literals, checks, bindings and
    evaluation), DIA-22 (printing) and DIA-23 (completeness) are added in both languages; none is retired. The corpus
    gains `typescript5`, a term of every kind; its JSON is byte-identical, its YAML quotes `++` and `??` in TypeScript
    alone (mbse-schemas' writers, both read back alike).

86. **Python3's binding targets hold its `Pattern`** (the proposal's Decided, "Every dialect has a `Pattern` union",
    "(ii)"). `Expressions.Python3.Pattern` lists the kinds Python's grammar allows as a target (its language reference,
    7.2): `variable`, `tuple`, `list` (the framework's), `starred`, `attribute`, `subscript` and `parenthesized`, each
    the schema its `Term` lists; `Comprehension.target` and `NamedExpr.target` hold it. As `TypeScript5`'s, a target is
    read as a helper, a `Terms.Part` (item 72): its terms follow the clause's own (a comprehension's iterable and
    conditions, a named expression's value), so a form's arguments are reordered, and `make`, printing, scopes,
    `target_names` (now of a term, or of a part and its terms), the evaluator's generator and the checks read it there.
    A target's own checks (a name an identifier, an attribute's name one, a target present) are its holder kind's, as
    validation does not read a helper; a namedexpr's signature is any number of arguments. A hole may now stand within
    a helper's attributes in a translation pattern (`Translators`), as a comprehension's target `N` does in the rules
    of `all`, `any` and counting. Stored data and the wire are unchanged: the branch names are the same, and the
    corpus is byte-identical. A kind no target is (`binop`) is refused there by mbse-schemas. Tested in DIA-19.

## Settled in stage 5 (C and Cpp), for the user's review

Built as the user decided, the decisions now recorded in mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided) and its dialects' items (its questions 3, 5, 6, 8 and
9, the revision of 2026-11-03 that each of C and C++ defines the kinds they share, the sublanguage unions' "(b)", "Every dialect has a
`Pattern` union", "(ii)", and, from the review of 2026-11-04, "A name is whatever the language's own grammar makes
it") and as the brief for stage 5 asked; each choice below is where they were silent. Items 88, 90, 92 to 94, 96, 98
and 100 are revised by that review, and items 104 to 106 added; items 87 to 89, 91, 94, 96, 98, 100, 103, 105 and 106
are revised by the user's decisions of 2026-11-04 on item 106 (mbse-basis [CAP-230: the C++ expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-230.md#decided), "C++ writes a name used as an
expression only as `idexpression`" and "C++'s init capture holds its name as a `Pattern`", and
[CAP-229: the C expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-229.md#decided), "C's writers stay, for code generation"), and item 107 added.

87. **Kinds, named and shaped as mbse-programs has them** (`mbse-programs/python3/mbse/Programs/Ccpp/Syntax.py`): each a
    value object `Expressions.C.<Name>` or `Expressions.Cpp.<Name>`, with mbse-programs' properties in source order,
    its tag the name lowercased. `Expressions.C.Term` has 25 branches: `literal`, `constant`, `concatenatedstring`,
    `variable`, `parenthesizedexpression`, `genericselection`, `subscriptexpression`, `callexpression`,
    `memberexpression`, `postfixexpression`, `unaryexpression`, `sizeofexpression`, `alignofexpression`,
    `castexpression`, `binaryexpression`, `conditionalexpression`, `assignmentexpression`, `initializerlist`,
    `designatedinitializer`, `compoundliteralexpression`, `statementexpression`, `extensionexpression`, `typeid`,
    `error` and `missing`. `Expressions.Cpp.Term` has 39: C's but `variable`, `genericselection` and
    `compoundliteralexpression`, and `userdefinedliteral`, `idexpression`, `thisexpression`, `lambdaexpression`,
    `foldexpression`, `requiresexpression`, `functionalcastexpression`, `namedcastexpression`, `typeidexpression`,
    `awaitexpression`, `sizeofpackexpression`, `noexceptexpression`, `newexpression`, `deleteexpression`,
    `throwexpression`, `yieldexpression` and `packexpansion`. The kinds C held before (`constant`, `variable`,
    `call`, `member`, `subscript`, `unary`, `binary`, `conditional`, `cast`) are replaced by these; the writers keep
    their names (item 94).
88. **Names, as the grammar makes them** (the proposal's Decided, "A name is whatever the language's own grammar makes
    it", and "C++ writes a name used as an expression only as `idexpression`"). In C, an identifier used as an
    expression is the framework's `variable` (`name`), as C's grammar has a plain identifier expression. In C++, every
    name used as an expression is an `idexpression` (mbse-programs' `IdExpression`, its one kind), holding Cpp's `Name`
    union (`identifier`, `qualifiedname`, `templateid`, `operatorname`, `conversionname`, `literaloperatorname`,
    `destructorname`, and `decltypespecifier` where a name's place holds it): `x` is an `idexpression` of the identifier
    `x`, and `Expressions.Cpp.Term` has no `variable`. An `idexpression` is a lexical reference (item 107): of an
    identifier, to its spelling, which validation requires bound and evaluation resolves; of any other name
    (`std::cout`, `f<int>`), resolved by the scope alone, the terms it holds (a template's arguments) checked in scope,
    and refused by evaluation by name.
    Elsewhere a name is a node wherever mbse-programs (and tree-sitter) has one: where mbse-programs holds a `Name`,
    each dialect holds its `Name` union, C's of one branch, `identifier` (`Expressions.C.Identifier`, its `spelling`),
    as an identifier is C's one name (a member's `member`, a named type's, a struct's or an enum's `name`, an
    identifier declarator's `name`); where mbse-programs holds an `Identifier` alone, its `Identifier` directly (C's
    and C++'s field designator's `name`; C++'s simple capture's `name`, `sizeof...`'s `pack`, a type parameter's and a
    template template parameter's `name`); an init capture's `name`, a binding target, holds C++'s `Pattern` (item
    89). A `str` stays where mbse-programs has one: an
    attribute's `name` and `namespace`, a `using_namespace`. An identifier is checked as mbse-programs checks it
    (letters, digits, `_` and `$`, not starting with a digit) wherever one is held: the framework's variable's `name`,
    and every `identifier`'s `spelling`.
89. **Sublanguages and helpers, each a union of its own, a schema a branch of the union of every subterm it may be**
    ("(b)"). `Type` is a type name, `typeid` (its `specifiers` and abstract `declarator`), and invalid syntax; `Term`
    lists `typeid` too, for the subterms that may be an expression or a type alike (`sizeof(int)`, `_Generic`'s
    controlling operand, `offsetof`'s first argument), and `designatedinitializer`, an initializer list's item.
    `Pattern` is each dialect's binding targets ("(ii)"): C's holds invalid syntax alone and nothing holds it, as C
    expressions bind no names; C++'s lists `identifier` (`Expressions.Cpp.Identifier`, one schema in `Name` and `Pattern`, "(b)")
    beside `error` and `missing`, and an init capture's `name` holds it (the proposal's Decided, "C++'s init capture
    holds its name as a `Pattern`"), the one target a C++ expression binds (a lambda's parameters and a requires
    expression's are declarations; structured bindings are not expressions). The helpers' unions are named after
    mbse-programs' categories: C's `Name`, `Specifier`, `Declarator`, `Parameter`, `AttributeSpecifier`, `Designator`
    and `Initializer`; C++'s `Name`, `Capture`, `Requirement`, `Designator`, `Initializer`, `Specifier`, `Declarator`,
    `Parameter`, `TemplateParameter`, `ExceptionSpecification` and `AttributeSpecifier`. `Specifier` lists the attribute
    specifiers, as `TypeId` lists them among its specifiers; C++'s `TemplateParameter` a `parameterdeclaration` and its
    `Initializer` an `initializerlist`. Each dialect defines its own copy of each kind and helper they share
    (`Expressions.Cpp.TypeId` holds C++'s specifiers), without what only the other has (C's array declarator's `static`,
    its index designators, `_Generic`, compound literals, `typeof`, `_Atomic(type)` and `_BitInt` are C's alone). The
    framework reads a sublanguage's or a helper's value as a `Terms.Part`, and `Terms.node(tag, record)` reads it
    nested.
90. **Literals refine the framework's** (CAP-233, PRI-023): `Expressions.C.Literal` adds the encoding `prefix` (`L`,
    `u8`, `u`, `U`), its `quote` (`'` a character, `"` a string), an integer's `base`, `separators` (`'` between
    digits) and the `suffix` as written; `Expressions.Cpp.Literal` adds a raw string's `raw` and `delimiter`. An
    integer is an int, a floating literal a float, C23's and C++'s `true` and `false` a bool, a string a str, and a
    character its code, an int (its text keeps the character). `SUFFIXES` are each language's, by the value's type, as
    regular expressions (C's `u`, `l`, `ll`, `wb`, in either case and order, `f`, `l`, `df`, `f32`, ...; C++'s `z`,
    `f16`, `bf16`, ...); a suffix or a prefix the language does not write is a problem, and so is a value out of range
    (PRI-023), an integer that fits none of the types its suffix and base allow (`Domains.out_of_range`: `2**70`,
    "integer literal 1180591620717411303424 does not fit any type"; `2**70` or `-5` with `u`, "... does not fit
    'unsigned long long'", the last type the suffix allows), its type the one evaluation gives it, so that validation
    reports what evaluation would refuse. The prefix and the suffix are what the literal is, not its spelling: two
    literals of one value and different suffixes are different terms. A character's quote is C's spelling, as `'a'` is
    an `int` there, as `97` is, and not C++'s, where `'a'` is a `char`: what the literal is (PRI-002: a translation
    keeps it or refuses it, never turns it into an int silently). `SPELLING` names each language's: C's `text`,
    `problems`, `quote`, `base` and `separators`; C++'s `text`, `problems`, `base`, `separators`, `raw` and
    `delimiter`. A suffix neither language writes types the literal as `Anything`, unknown, not as a domain named in
    prose. `constant` is each dialect's own,
    for what no schema holds: `nullptr`, its `singleton` (C23's alone in C). C++'s `userdefinedliteral` holds a
    `literal` and its `suffix` (`10_km`).
91. **What each kind binds**: a function declarator's parameters, a lambda's parameters and init captures (an init
    capture's `Pattern`, where it is an identifier; invalid syntax binds none), and a requires expression's parameters,
    within it (`scopes(tag)`, `bound_names`). A callee is a term (`callexpression`'s
    `function`), whose names must be bound, as every reference's.
92. **Subterms that may be empty**: `optional` paths written `"*.subterm"` match that subterm at any helper depth
    (`Terms.Kind`'s, new): an array declarator's `size`, a designator's range's `last`, a noexcept specifier's
    `condition`, a parameter's `default` argument, and a lambda's or a template parameter's `requires` clause, wherever
    a type name or a lambda nests them (`OPTIONAL`). A kind's own: GNU's `a ?: b`'s `consequence`, a fold's `left` or
    `right` (`(x + ...)` has one of them), a `throw`'s `operand`, a lambda's `template_requires`. A compound literal
    requires its type and its initializer list, an empty one (`{}`) held as written since mbse-schemas 0.26.9 (item
    99); the printer writes the list it holds.
93. **A body of statements or declarations is not part of the term** (Decided, 5, "(i)"): a lambda's and a statement
    expression's, which always have one, are not held at all, and printed `{}`; a struct's, a union's or an enum's,
    which may be absent (`struct S` names a type, `struct S {}` defines one), is said by `body`, a bool, printed `{}`
    where it is true.
    Superseded for the C family by the user's rule that a crossover is a property of the term (mbse-programs' port,
    Stage 4): a lambda's and a statement expression's compound statement is its `block`, of the open unions
    `Expressions.C.Expressions.Block` and `Expressions.Cpp.Expressions.Block`; a struct's, a union's or a class's member
    declarations its specifier's `members`, of `Expressions.C.Types.Members` and `Expressions.Cpp.Expressions.Members`,
    `body` still saying whether a body is written; and a conditional directive's group its `group`, of
    `Expressions.C.Preprocessor.Group`. mbse-programs extends each; printed `{}`, a group not at all.
94. **Writers kept, writing the complete kinds** (PRI-019 for every other term): `literal(value, suffix)`,
    `identifier`, `unary`, `binary`, `conditional`, `cast(type, operand)`, `member(object, name, operator=".")`,
    `subscript(object, *indices)` and `call(function, *arguments)`, as a `Writers(dialect, writer)` each dialect has;
    both write a member's name as an `identifier`, its `Name`; `identifier(name)`, and a callee named by a string, is
    C's `variable` and C++'s `idexpression` of the identifier (Cpp's `Writers` derives C's, its one difference). They
    stay, for code generation, as the user decided (2026-11-04, mbse-basis [CAP-229: the C expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-229.md#decided)): "4. for codegen, we keep the writers separately
    because they emit code not just wire format for the model". A cast's `type` is a spec of the dialect's `Type`,
    written through the builders: the writer does not read a type name from a string, which would guess whether each
    word is a keyword or a type's name (PRI-025), so `PRIMITIVES` is gone. A native value is written as its literal (a
    bytes has none).
95. **Standards as data**: `STANDARDS` names C11, C17 and C23, and C++17, C++20 and C++23; each kind's `standards` names
    those that have it (C's `constant` C23's alone; C++'s `requiresexpression`, `awaitexpression`,
    `yieldexpression` and `designatedinitializer` C++20's and C++23's; GNU's `statementexpression`,
    `extensionexpression` and `labeladdressexpression`, `EXTENSIONS`, none). A feature within a kind or a helper (C23's `typeof`, `alignof` beside
    `_Alignof`, C++20's lambda template parameters, C++23's `a[i, j]`) is not recorded: whether a term is in a
    standard is a constraint, to come. C++26 (pack indexing, reflection, splices, contracts) is outside `Cpp`.
96. **Evaluation keeps what C evaluated** (Decided, 8): `Evaluators.EVALUATED` names the kinds that replaced C's
    former ones, evaluated in their complete shapes by C's rules (`Cpp`'s interpreter is C's, over its dialect, its
    `EVALUATED` C's with `idexpression` in place of `variable`, `interpreter(dialect, evaluated)`); a
    literal's type is what its text encodes (`Domains.literal(attributes, language)`: its suffix and base, as C's
    tables give them; `'a'` C's `int` and C++'s `char`), an integer that does not fit raising "integer literal N does
    not fit 'T'". Every other kind, and what an evaluated kind holds beyond its former shape (an operator with no rule
    here, a literal of a type no evaluator has values of, a cast to a type that is not arithmetic, several indices, a
    callee that is not a name, a C++ name that is not an identifier, "Cpp idexpression of a name that is not an
    identifier is not evaluated", GNU's `?:`), is refused by name. Invalid syntax is refused by name first, `ValueError`,
    as every dialect refuses it, where a term stands and where a cast's type does ("C error is not evaluated"), before
    the check that the type is arithmetic. `Domains` gains the vocabularies of the new operators,
    `size_t` for `sizeof` and `alignof`, and `nullptr_t`; `arithmetic(names)` reads a type
    name's keywords to an arithmetic type.
97. **Printing**: `Text.ToText` ports mbse-programs' printer (`Ccpp/_Printer.py`) for both, byte-identical in both
    languages: C's precedence and C++'s (`<=>`, `.*`, `->*`), parentheses around a template argument that holds `>`, a
    literal with no text written with what it encodes (`5u`, `0x1fu`, `u8"s"`, a character as its character, C's
    escapes, a raw string in its delimiter's parentheses, an infinity or a NaN as `INFINITY` or `NAN`), a named
    cast's operand at the comma's precedence as mbse-programs writes it. Invalid syntax is written as written,
    wherever it stands. `FromText` is mbse-programs' (Decided, 6).
98. **Translators keep what they translated** (Decided, 9): Patterns <-> C and Patterns <-> Cpp share one rule set,
    `Patterns_C.RULES`, over the complete kinds (`_Patterns.CFamily`), a member's name an identifier in both, but for a
    name used as an expression (`Patterns_C.IDENTIFIER`), a Patterns `variable` C's `variable` and C++'s `idexpression`
    of the identifier (`CFamily.idexpression`), a C++ name that is not an identifier refused by name ("Cpp idexpression
    has no Patterns counterpart"); C++'s add one backward rule, a string written with its quote (`"s"`) as Patterns'
    string, since a quote is not C++'s spelling (item 90). A C++ character (`'a'`, a `char`), a literal with a suffix or
    a prefix, a cast and every other kind have no Patterns counterpart and are refused by name ("Cpp literal 97 of char
    has no Patterns counterpart", "C castexpression has no Patterns counterpart").
99. **Found, and resolved by mbse-schemas 0.26.9: an empty value object held directly as a property**: in 0.26.8 an
    empty initializer list in a compound literal read back absent (so it was printed `{}` and not required), and a
    lambda's empty declarator `()` read back absent, `[]() {}` as `[] {}`. mbse-schemas 0.26.9 (EMB-13) stores an
    empty value object held as a property, a container element or an inserted element present and empty, distinct
    from absent, so the workarounds are removed: a compound literal requires its initializer list again (item 92), and
    mbse-programs' distinction is restored, "Without a declarator, the lambda has no parameter list: `[] { ... }`":
    `[]() {}` reads back as `[]() {}`. DIA-24 and DIA-25 assert both round trips.
100. **Completeness as data**: `grammars/c-tree-sitter.json` (tree-sitter-c 0.23.6, 125 named node types) and
    `grammars/cpp-tree-sitter.json` (tree-sitter-cpp 0.23.4, 206), each node mapped to `Term`'s kinds, `Type`'s
    branches, a helper, or listed as not an expression with its reason, with the grammar's supertypes. DIA-26 asserts
    every branch of each `Term` and `Type` is the grammar's but invalid syntax; no test reads tree-sitter, which
    neither implementation depends on. tree-sitter-cpp's index and range designators are C's and GNU's, not C++'s.
    tree-sitter-c's `identifier` and `field_identifier` map to C's `Identifier` helper, as tree-sitter-cpp's do to
    C++'s; tree-sitter-c's `identifier` as an expression is C's `variable`, tree-sitter-cpp's C++'s `idexpression` (as
    is its `null`, which holds `NULL`).
101. **Invalid syntax in every sublanguage** (CAP-227, CAP-228): every dialect's `Type` and `Pattern` (Python3's
    `Pattern`, TypeScript5's `Type` and `Pattern`, C's and C++'s) list `error` and `missing`, so that invalid syntax
    stands where a type or a target does; it is reported as a problem (`Terms.invalid_problems`, new, which each
    dialect's checks read within a helper), printed as written, and refused by Python3's evaluator, "Python3 error is
    not evaluated". This supersedes item 71's "`error` and `missing` are `Term`'s alone".
102. **The framework**: `Terms.Node` and `Terms.node(tag, record)`, a term or a helper read nested, move from
    TypeScript5 into the framework, which C and C++ read too (TypeScript5's `Expressions.Node` is it).
103. **Tests**: DIA-11 (C) and DIA-12 (C's evaluation) are rewritten over the complete kinds under their IDs; DIA-18
    gains C's and C++'s literal spellings; DIA-24 (kinds), DIA-25 (printing) and DIA-26 (completeness) are added in both
    languages; FRM's samples hold every kind of each (FRM-11 prints them, and checks invalid syntax in each `Type` and
    `Pattern`); TRN-08 is rewritten for the shared rules; tutorial 8 writes its cast through `cast`, its type through
    the builders. None is retired. The review of 2026-11-04 adds, under the same IDs: DIA-11 a literal out of range;
    DIA-24 C's `Name` and where each dialect holds an identifier, a field designator's identifier checked, the quote in
    C's spelling and not C++'s, a C++ term refused by C's validation ("a Cpp idexpression is not a C term", since
    2026-11-04, as stage 2 asserted of a variable), and invalid syntax refused by C's evaluator; TRN-08 a member's name
    an identifier in C, a C++ string with its quote translated, and a C++ character refused. The corpus's `c` and `cpp`
    cases hold every kind; their JSON is byte-identical. Steps A and B of the brief, kinds and printing, landed in one
    commit, as FRM-02 needs each sample to hold every kind and FRM-11 prints them.
104. **Domains' tables are not mutated**: `BINARY` (the arithmetic operators and the comma) and `BINARY_CPP` (them, the
    comma, `<=>`, `.*` and `->*`) are each built whole from the arithmetic operators, and `UNARY` holds `*`, `&`, `++`
    and `--` from the start, so that no module table changes after another is built from it.
105. **The corpus**: the `c` and `cpp` cases write their names as identifiers and their cast's type through the
    builders; their text is unchanged, their JSON byte-identical in both languages. Since 2026-11-04 the `cpp` case
    writes each name used as an expression as an `idexpression`, and its lambda an init capture (`n = 1`) whose name is
    a `Pattern`; Python's builds it under a name of its own (`cpp_me`), so that the `c` case's terms, written later,
    keep C's identifier.
106. **Not changed here, waiting on the user**: typing literals by their suffix before CAP-232 (item 96). The empty
    value object workarounds (items 76, 92 and 99) are resolved by mbse-schemas 0.26.9, now pinned. Decided on 2026-11-04 (the proposal's
    Decided): C++ writes a name used as an expression only as `idexpression` (item 88), C++'s init capture holds its
    name as a `Pattern` and nothing holds C's (item 89), and C's writers stay, for code generation (item 94).
107. **A reference's name may be a name node** (settled in stage 5's follow-up, for the user's review): the framework
    read a reference's name as its `name`, a string, and C++'s `idexpression` holds a `Name`, a helper.
    `Terms.name_of` (`nameOf`) and `Terms.reference_name(name)` (`referenceName`, new) read a name node as its
    identifier's spelling, and any other name node (`std::cout`, `f<int>`, an identifier with no spelling) as no name
    (None, null). Validation requires a named lexical reference bound and not one with no name, and checks the terms a
    name node holds as an application's, in the kind's scopes ("name argument 0: idexpression 'w' is not bound");
    `Symbolics.free` collects their names; a translation's built reference adds its arguments' names; C's scope refuses
    a reference with no name by name, and a call's callee must be a named reference. A string `name` reads as before,
    so every other dialect is unchanged. Tests, under their IDs in both languages: FRM-01 (C++'s union has no
    `variable`), FRM-11 (C++'s recovered name an `idexpression`), DIA-24 (names as `idexpression`s, validation, scopes
    and evaluation of names that are not identifiers, an init capture's `Pattern`, invalid syntax there binding none,
    a term there refused, "'idexpression' is not a member of a union value", and C's `Pattern` held by nothing),
    DIA-25 (C++'s names printed from `idexpression`s, init captures' names as `Pattern`s), DIA-26 (tree-sitter-cpp's
    `identifier` and `null` an `idexpression`) and TRN-08 (C's rule set but for a name, a Patterns `variable` C++'s
    `idexpression` and back, a C++ name that is not an identifier refused).

## Settled in the namespace rename, for the user's review

Built as the user decided ("The namespace": `Expressions.<family>.<dialect>`, mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided))
and as the user answered its eight questions (2026-11-05, "yes, go"); a rename only, each choice below is where they
were silent. The JSON corpora change only where a schema or singleton name appears (`domains`), byte-identical across
the languages; every other case's wire is unchanged, since branch tags are.

108. **The mapping.** Each dialect's schemas, singleton, install, Python package and TypeScript module are named by its
     path, below `Expressions`; no alias for the old names:

     | Old | Path (schemas, singleton) | Python package | TypeScript module, package export |
     |---|---|---|---|
     | `Patterns` (*superseded* 2026-11-09 by item 122: `Expressions.Patterns.Expressions`) | `Expressions.Framework.Patterns` | `mbse.Expressions.Framework.Patterns` | `src/Framework/Patterns`, `@mbse/expressions/Framework/Patterns` |
     | `Python3` | `Expressions.Python.Python3` | `mbse.Expressions.Python.Python3` | `src/Python/Python3`, `@mbse/expressions/Python/Python3` |
     | `TypeScript5` | `Expressions.TypeScript.TypeScript5` | `mbse.Expressions.TypeScript.TypeScript5` | `src/TypeScript/TypeScript5`, `@mbse/expressions/TypeScript/TypeScript5` |
     | `C` | `Expressions.C.Expressions` | `mbse.Expressions.C.Expressions` | `src/C/Expressions`, `@mbse/expressions/C/Expressions` |
     | `Cpp` | `Expressions.Cpp.Expressions` | `mbse.Expressions.Cpp.Expressions` | `src/Cpp/Expressions`, `@mbse/expressions/Cpp/Expressions` |
     | `SystemVerilog` | `Expressions.SystemVerilog.Expressions` | `mbse.Expressions.SystemVerilog.Expressions` | `src/SystemVerilog/Expressions`, `@mbse/expressions/SystemVerilog/Expressions` |
     | `Matlab` | `Expressions.MATLAB.Expressions` | `mbse.Expressions.MATLAB.Expressions` | `src/MATLAB/Expressions`, `@mbse/expressions/MATLAB/Expressions` |
     | `Excel` | `Expressions.Excel.Expressions` | `mbse.Expressions.Excel.Expressions` | `src/Excel/Expressions`, `@mbse/expressions/Excel/Expressions` |
     | `Latex` | `Expressions.LaTeX.Expressions` | `mbse.Expressions.LaTeX.Expressions` | `src/LaTeX/Expressions`, `@mbse/expressions/LaTeX/Expressions` |

     So `Expressions.Python3.BinOp` is `Expressions.Python.Python3.BinOp`, the singleton `Expressions.C` is
     `Expressions.C.Expressions` (`store.Instances.Expressions.C.Expressions`), a Patterns domain
     `Expressions.Framework.Patterns.uint8` (since item 123, ISO/IEC 11404's `modulo(256)`, whose schema is
     `Expressions.ISOIEC11404.Expressions.modulo_256`, where it wraps arithmetic, and `octet` where it holds a code), and an install's uid `mbse.Expressions.C.Expressions/1`. The package
     `mbse.Expressions.Dialects`, the directory `src/Dialects` and the export `@mbse/expressions/Dialects/*` go; the
     package exports and `deno.json` list each dialect by its path. Each family is a package of its own in Python
     (`mbse.Expressions.C`, whose docstring names its standard), holding its dialect; TypeScript's family directory
     holds only its dialect. A dialect's modules keep their names (`mbse.Expressions.C.Expressions.Expressions`, its
     kinds; `.Text`, `.Evaluators`, `.Domains`), and `mbse.Expressions`' own `Expressions`, `Evaluators`, `Domains`
     and `Partials` are still Patterns'. Tests: every case under its ID, renamed; CONF (the `domains` case).

109. **The branch tags stay** (the user's answer 4): `Expressions.Framework.Term`'s branches are still `patterns`,
     `python3`, `typescript5`, `c`, `cpp`, `systemverilog`, `matlab`, `excel` and `latex`, each its dialect's name in
     lowercase, as before.

110. **A dialect is made by its path, and named by it.** `Terms.Dialect(path, kinds, ...)` takes its path below
     `Expressions` (`"Python.Python3"`, `"C.Expressions"`), kept as `path`; its `union` is `Expressions.<path>.Term`,
     and its `name()` is `Terms.dialect_name(path)` (TypeScript `Terms.dialectName`), added: its own name, or its
     family's where its own says only that it is the family's expressions. The names are `Patterns`, `Python3`,
     `TypeScript5`, `C`, `Cpp`, `SystemVerilog`, `MATLAB`, `Excel` and `LaTeX`: MATLAB's and LaTeX's are now spelled as
     their families are, the makers' way, so the messages that name a dialect say so ("a Patterns let is not a MATLAB
     term", "Patterns quantifier 'all' has no LaTeX counterpart"), and the tags are unchanged, lowercase. A dialect's
     name read from another's union (a foreign term's message, C's scope refusing a name that is not an identifier)
     is `dialect_name` of that union's path. Tests: FRM-01 (the names), FRM-04 (holders by path), and the messages in
     FRM-11, FRM-12, DIA-03, DIA-09, TRN-01, TRN-05, TRN-07, TRN-12, TRN-14 and COL-06.

111. **What keeps its name.** The translators' modules (`Translators.Patterns_Matlab`, `Excel_Latex`, ...) and the
     classes and aliases of code that name a dialect (`_Patterns.Matlab`, `from mbse.Expressions.MATLAB import
     Expressions as Matlab` in the tests and tutorials) are identifiers, not schema or module paths of a dialect, and
     are not renamed; the translators' collection forms are keyed by the dialect's name (`"MATLAB"`), as their
     messages are. Renaming the translators' modules to the families' spellings is left for the user to decide.

## Settled in domains as data's stage 1, for the user's review

Built in domains as data's stage 1 (#27) as the user decided, the decisions now recorded in mbse-basis [CAP-097: value domains of published standards](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-097.md#decided),
[CAP-180: ISO/IEC 11404 datatypes replace the Basic expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-180.md#decided), [CAP-098: dialects over one framework](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-098.md#decided) and [CAP-227: the Python3 expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-227.md#decided), from [the domains proposal](../domains/README.md); each choice below is where they were
silent.

112. **The standard dialects.** `ISOIEC11404`, `IEEE754`, `IEEE1164` and `Unicode`, each a family holding its one
     dialect, `Expressions`, laid out as every dialect is (item 108; mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided), "The namespace"): the Python package `mbse.Expressions.<Family>.Expressions`, at `mbse/Expressions/<Family>/Expressions/`, its
     module `Expressions` holding `install`, `define` and `STANDARDS`, which the package exports; TypeScript's at
     `src/<Family>/Expressions/`, exported as `@mbse/expressions/<Family>/Expressions` and nothing for the family. Each
     dialect is a singleton of its own schema, `Expressions.<Family>.Expressions`, a branch of `Expressions.Framework.Dialect`
     (`isoiec11404`, `ieee754`, `ieee1164`, `unicode`), with its kinds of domain and no terms. Their `define`s write
     Patterns' former eight domains under their standards' names: `boolean`, `integer`, `octetstring`, and `octet`
     and `modulo(256)`, which split the former `uint8`, C's name, not 11404's (item 123); `binary64`, `binary32`;
     `std_logic`; `string`; their uids are `mbse.Expressions.<Family>.Expressions.define/1`
     (an install's uid kept while its content changes is mbse-basis
     [CAP-254: an install's uid changed with its content](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-254.md), as the
     user decided).
     Patterns' install keeps its terms, holder, singleton and operations; its `define` writes its operations alone.
113. **`Expressions.Framework.DomainKind` is a union of the dialects' kind unions**, as `Term` is of their `Term`s:
     each dialect with kinds adds `Expressions.<path>.DomainKind`, the branch named by its tag, so a domain's `kind` is
     written its dialect, then its kind (`u.ieee754(lambda v: v.ieee754(...))` within `d.kind(lambda k:
     k.as_value(lambda a: a.as_union(...)))`), and C's and C++'s `nullptr_t` are each their own. Each kind is named by
     its standard, its tag and its schema alike (2026-11-09, as the user decided: mbse-basis [CAP-097: value domains of published standards](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-097.md#decided),
     "Names are the standards' own"): ISO/IEC 11404's `boolean`, `integer`, `modulo`, `bitstring`, `octet`, `octetstring`, `state` and
     `packed` (`Expressions.ISOIEC11404.Expressions.OfBoolean`, ..., `OfState`, `OfPacked`), formerly `bool`, `bits`,
     `bytes` and `enum`, `modulo` and `octet` new (item 123); `state` is the generic enumeration, 11404's ordered
     `enumerated` added only when a dialect needs an order, and `packed` keeps its name, both decided 2026-11-09
     ([CAP-180: ISO/IEC 11404 datatypes replace the Basic expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-180.md#decided)); IEEE 754's `ieee754`, IEEE 1164's `ieee1164` and Unicode's `unicode`, unchanged. Patterns' code
     domains (`Domains.read`, until stage 2) read each by its dialect's tag and its own.
114. **Inferred properties, populated by hand**: `ordered` on every kind; an integer's, a modulo's (and SystemVerilog's
     `logic`'s) `least` and `greatest`; IEEE 754's `radix`, `precision` and `emax`. `Domains.read` (Patterns', until stage 2)
     ignores them.
115. **Each language's own kinds**: SystemVerilog's `logic` (`width`, `signed`), Python3's `str`, `nonetype` and
     `ellipsis`, TypeScript5's `string` and `null`, C's and C++'s `nullptr_t`, Excel's `error` (`members`); their
     domains are stage 3's. DOM-18 writes one of each by hand: a domain needs its dialect as owner.
116. *(Superseded 2026-11-09, as the user decided, mbse-basis [CAP-098: dialects over one framework](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-098.md#decided), "No `Uses`".)* ~~`Expressions.Framework.Uses(dialect, used)`, unique `[dialect, used]`, every
     dialect's adjacency `uses`. No entry is written yet: an install cannot bind its own singleton.~~ Now **no `Uses`**: the relation and every dialect's adjacency `uses` are removed, in both
     languages. A dialect's dependencies are its caller's install order (item 118); nothing checks it (the same
     decision). Tests: FRM-01 and DOM-17 assert each dialect's
     adjacencies, `domains` and `operations`.
117. **The reading interface**, `Framework.Domains`: `kind_of` (`kindOf`), `properties`, `name_of` (`nameOf`),
     `operations` and `arity`; "a domain needs a kind". `kind_of` gives `(dialect, tag, record)`, the dialect's tag
     first (2026-11-09, as the user decided: mbse-basis [CAP-097: value domains of published standards](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-097.md#decided),
     "`kind_of` gives the dialect too"), so that C's and C++'s `nullptr_t` are told apart
     (DOM-18). The code domains and signatures stay, `Dialect.infer`'s,
     marked as CAP-232's to replace. *(The code domains superseded by item 124, domains as data's stage 2; the
     signatures stay, without families.)*
118. **Every caller installs the standard dialects first**: tests, tutorials, the toolkit, the corpus and the skill. The
     corpus's `domains` case is ISO/IEC 11404's singleton and its domains, a state domain and a domain packing it into `octet` among them.
     Tests: DOM-17 (the standard dialects and the reading interface) and DOM-18 (each language's kinds) are added,
     DOM-13 to DOM-16 being retired IDs; EXP-05, EXP-06, EXP-13, FRM-01, DOM-03, DOM-05 and CONF-04 adjusted under
     their IDs; tutorial 7's T07.5 reads ISO/IEC 11404's domains through `Framework.Domains`.
119. **Not changed, for the user**: the package root's re-export of Patterns' `Domains`, `Evaluators`, `Expressions`
     and `Partials` (*decided* 2026-11-09: item 121), and Python3's complex number (*decided* 2026-11-09:
     item 120).
120. **Python3's complex number is its `constant`'s `complex`** (2026-11-09, as the user decided, (a),
     the smallest change: mbse-basis [CAP-227: the Python3 expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-227.md#decided), J). `Expressions.Python.Python3.Constant` holds `singleton` (`None` or
     `...`, unchanged) or `complex`, a value of `Expressions.Python.Python3.Complex`, whose `real` and `imag` are each
     IEEE 754's `binary64` (`Expressions.IEEE754.Expressions.binary64`); the flat `real` and `imag` floats go. A form
     reads it as a helper, `Part("complex", {"real": 0.0, "imag": 2.0})`; `P.constant(2j)` (TypeScript
     `P.constant(new P.Complex(0, 2))`) and `Text.FromText` write it through a spec, with no store. Python3's install
     so names IEEE 754's schemas and runs after IEEE 754's, as every caller's list has it (item 118); mbse-schemas
     refuses it otherwise. The corpus's `python3` case pins its bytes. Its checks' messages are unchanged. `1` stays a framework `literal` while `2j`, `None` and `...` are
     Python3 `constant`s, a split that follows mbse-schemas' basic scalars rather than Python's grammar, kept for now.
     Tests: DIA-19.
121. **The package root exports `Framework` alone** (2026-11-09, as the user decided: mbse-basis
     [CAP-098: dialects over one framework](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-098.md#decided), "The package root exports `Framework` alone"). A breaking change, in 0.9.0: `mbse.Expressions` (`__all__ = ["Framework"]`) and
     `@mbse/expressions` (`export * as Framework`) no longer re-export Patterns' `Domains`, `Evaluators`, `Expressions`
     and `Partials`, nor call Patterns "the neutral form of every constraint". Patterns is imported from its own path,
     as every dialect is: `from mbse.Expressions.Patterns.Expressions import Evaluators, Expressions as E`, TypeScript
     `import { Evaluators, Expressions as E } from "@mbse/expressions/Patterns/Expressions"` (its path since item 122).
     `mbse.Expressions.Translators` and every dialect's path are unchanged (a subpackage still imports as
     `from mbse.Expressions import Translators`). The TypeScript tests, the tutorials, the skill and the README import
     so; FRM-01 asserts the root's exports.

122. **Patterns is `Expressions.Patterns.Expressions`** (2026-11-09, as the user decided, (b):
     mbse-basis [CAP-098: dialects over one framework](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-098.md#decided), "Patterns' place"). Patterns
     is a family with one dialect named `Expressions`, as C's, MATLAB's and Excel's are, not a part of the framework:
     its schemas and singleton `Expressions.Patterns.Expressions` (`Expressions.Patterns.Expressions.Term`, `.Dialect`,
     `.Expression`, `.add`, ...; `store.Instances.Expressions.Patterns.Expressions`), its install's and define's uids
     `mbse.Expressions.Patterns.Expressions/1` and `mbse.Expressions.Patterns.Expressions.define/1`, its Python package
     `mbse.Expressions.Patterns.Expressions` (at `mbse/Expressions/Patterns/Expressions/`, its family
     `mbse.Expressions.Patterns` a package whose docstring says what it is), its TypeScript module
     `src/Patterns/Expressions/`, exported as `@mbse/expressions/Patterns/Expressions`, and its `Terms.Dialect` path
     `"Patterns.Expressions"`, whose name is still `Patterns`. This supersedes item 108's row for Patterns (the dialects
     proposal's Decided, Namespace, 1). No alias for the old names. Unchanged: the branch tag `patterns` (item 109,
     "for now"), the translators' modules (`Translators.Patterns_Matlab`, item 111), and the wire, so the corpora are
     unchanged. Tests: every case that names Patterns' path, under its ID.

123. **`uint8` split by ISO/IEC 11404's own definitions** (2026-11-09, as the user decided: mbse-basis
     [CAP-180: ISO/IEC 11404 datatypes replace the Basic expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-180.md#decided), "`uint8` split by 11404's own definitions"). The former `uint8`, 8 bits, unsigned and wrapping, was misnamed `octet` (item 112): 11404's `octet`
     (§10.1.7) is a code, non-numeric, with no arithmetic, and wrapping arithmetic is its `modulo` (§10.1.2). So ISO/IEC
     11404's install adds two kinds, `octet` (`Expressions.ISOIEC11404.Expressions.OfOctet`: `ordered` alone) and
     `modulo` (`OfModulo`: `modulus`; inferred `least`, `greatest`, `ordered`), and its `define` writes the domains
     `octet` (of `octet`, `ordered`) and `modulo(256)` (`modulus` 256, `least` 0, `greatest` 255, `ordered`). The
     domain is named in 11404's notation; its schema, `Expressions.ISOIEC11404.Expressions.modulo_256`, and the
     define's symbol for it spell it as a dotted identifier, as mbse-schemas' names must be (*agent*, for review).
     `integer` keeps `width`, `signed` and `overflow`. Patterns' code domains gain `OfOctet` (a code 0 to 255, ordered,
     no `fit`) and `OfModulo` (`modulus`; `bounds`, and `fit`, the remainder by the modulus), which `Domains.read` gives
     for the two kinds until stage 2; a packed domain's representation may be an octet ("a packed domain's
     representation is an octet, or an integer or bits of a width"); the families of `SIGNATURES` take a modulo among
     the numbers and the ordered values, an octet among the ordered values only. Each use of `uint8`: a code (a packed
     domain's representation: the corpus's `domains` case, EXP-06, DOM-03, DOM-05) is `octet`; arithmetic (EXP-13,
     DOM-05, DOM-17, T07.5, tutorial 8's introduction) is `modulo(256)`; C's `uint8_t` and the code domains' `uint8`
     (DOM-01), an unsigned integer of width 8, are not 11404's and stay. The corpus's `domains` case gains
     `modulo(256)`. Tests: DOM-01, DOM-02, DOM-03, DOM-05, DOM-06, DOM-07, DOM-09, DOM-17, EXP-06, EXP-13, FRM-01 and CONF-04,
     under their IDs. *(The code domains `OfOctet` and `OfModulo`, `Domains.read` and the families superseded by
     item 124, domains as data's stage 2.)*

## Settled in domains as data's stage 2, for the user's review

Built in domains as data's stage 2 (#28), from the user's decisions now recorded in mbse-basis [CAP-098: dialects over one framework](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-098.md#decided) ("No lone
terms") and [CAP-232: domains inferred for terms](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-232.md#decided); each choice where they were silent is marked *(agent)*.

124. **Patterns' code domains go**, in both languages: the kinds `OfBool`, `OfInteger`, `OfModulo`, `OfOctet`,
     `OfIeee754`, `OfBits`, `OfBytes`, `OfUnicode`, `OfIeee1164`, `OfEnum` and `OfPacked` (their data classes, builders
     and `Kind`s), their base `Domain` (with TypeScript's `equals`), `read`, `FORMATS`, `ROUNDINGS`, `OVERFLOWS` and
     `STATES`, the signatures' families, and `Expressions.CORE`. What stays in Patterns' `Domains` is inference's code,
     marked CAP-232's to replace: `Bool`, `Int`, `Float`, `Str` and `Bytes`, now the framework's `OfTypes` (TypeScript
     `new OfTypes("int", BigInt)`, ...), named as before; `Object`, `Anything`, `Records`, `List`, `Keyed`, `items_of`,
     `of`, TypeScript's `nativeDomain`, `SIGNATURES` (without families: `add` is `(T, T) -> T for T in int | float`,
     the bitwise operations and shifts `(int, int) -> int`), `QUANTIFIERS`, `LIST` and `MAPPING`; and evaluation's
     `Collection` and `Record`. `Ieee754` is unchanged. Inference no longer takes an environment's domain of a width,
     a format or an enumeration, which no code can now build.
125. **Validation reads stored operations through the holder.** `Terms.Kind` gains `operations(store)` *(agent)*: for
     a kind whose operations are data, those its dialect names in a store, by name, each its `Schemas.OfExpression`.
     Patterns' `call` gives `Domains.operations(store.Instances.Expressions.Patterns.Expressions)`, and validation
     reads it from `Proxies.store_of(term)` in place of its vocabulary: an operation the singleton does not name is
     refused ("'f' is not an operation Patterns defines"), and one given another number of arguments than its
     pattern's variables reported ("add takes 2 arguments, got 1"), the messages as before. A term held in an
     `Expression`, however deep, reaches its store; a lone term does not, and mbse-schemas' `TypeError`, "the value
     does not belong to a store", stands *(agent)*. A store where `Patterns.define` has not run names no operation, so
     every call is refused *(agent)*. Only such a kind reaches the store: every other dialect validates a lone term as
     before, and SystemVerilog's evaluator is unchanged *(agent)*. Evaluation is unchanged.
126. **Patterns' evaluator checks native types**: an operand's domain is the native type it is written with (an int, a
     float; TypeScript's `bigint`, `number`), in place of the data classes; its messages are unchanged. Its residuals'
     literals are written for any basic scalar (`Partials`), as before.
127. **Every caller runs `Patterns.define`** after the installs: the suites' setups, the tutorials' toolkit
     (`cold_chain`), CONF-04 on the corpus's store, and the skill. The corpus itself is unchanged.
128. **The suites' `term(spec)` helper writes a holder**, `store.Expressions.Framework.Expression(lambda e:
     e.root(dialect.spec(spec)))`, and gives its root (`Terms.term(holder)`): item 8's helper, now within a holder
     (Decided, C). A case that validates a term decoded or built alone writes it into a holder first.
129. **Tests**, under their IDs in both languages: DOM-01 rewritten as inference's natives' domains (`OfTypes`, `of`,
     `Object`); DOM-02 retired; DOM-03, DOM-05 and DOM-17 read stored domains through `kind_of`, `properties` and
     `name_of`; DOM-06 and DOM-07 keep evaluation's comparisons and arithmetic; DOM-09 signatures over natives and
     collections; DOM-10 to DOM-12 `Ieee754` directly; EXP-06 and EXP-13 (the stored operations are what validation
     reads, `SIGNATURES` the same names in order, a lone Patterns call refused, a store without `Patterns.define`
     refusing every call); CONF-04 (each case validated within a holder); FRM-04 (a decoded term validated within a
     holder); COL-07; and every suite's `term` helper and setup. SKL-03's count of links follows the skill. The skill,
     EQUIVALENCE and the test plans follow; the deliberate difference in comparing domains (`==`, `.equals()`) goes
     with the data classes.
130. **What only Patterns' code used goes**: `Same`'s `family` (`Framework.Domains`), and validation's refusal of an
     operator outside a closed kind's code vocabulary (`Terms`), a closed kind's operations now read as data; code no
     input reaches is removed (mbse-basis
     [PRI-039: 100% coverage of both](https://github.com/pitaman71/mbse-basis/blob/main/docs/PRINCIPLES.md#PRI-039)).
     `closed` stays, evaluation's.

## Settled in domains as data's stage 3, for the user's review

Built in domains as data's stage 3 (#30), from the user's decisions now recorded in mbse-basis [CAP-097: value domains of published standards](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-097.md#decided) (K, N, the
scope of stored domains, R and the links between dialects), [CAP-267: C and C++ terms read under the ABI their holder names](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-267.md#decided) (one dialect per ABI, M, P and Q) and
[CAP-230: the C++ expression dialect](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-230.md#decided) (M); each choice where they were silent is marked
*(agent)*. Group 1 (C, C++ and the ABI dialects) is 131 to 140,
group 2 (SystemVerilog) 141 to 148, group 3 (Python3, TypeScript5, MATLAB and Excel) 149 to 153. A breaking change, in
0.9.0, a breaking release anyway.

131. **C's and C++'s domains stored.** Each install adds its domains' schemas, each a `Schemas.OfAny` of the scalar it
     narrows (an int, a float, or `str` where the format's values are text), named as a dotted identifier with no
     leading `_` *(agent)*, since mbse-schemas refuses a symbol beginning with `_`: `Expressions.C.Expressions.Float16`,
     `Decimal32`, `int32_t`, `bool`; `Expressions.Cpp.Expressions.std_float16_t`, `std_bfloat16_t`. `C.define` (uid
     `mbse.Expressions.C.Expressions.define/1`) and `Cpp.define` (`mbse.Expressions.Cpp.Expressions.define/1`), run
     after the installs in a transaction of their own, idempotent, write, in the design's order *(agent)*, `bool`,
     `int8_t` to `int64_t` (11404's `integer`), `uint8_t` to `uint64_t` (11404's `modulo`), then C's `_Float16` to
     `_Float128` and `_Decimal32` to `_Decimal128`, or C++'s `std::float16_t` to `std::float128_t` and
     `std::bfloat16_t` (no `format`: `width` 16, `radix` 2, `precision` 8, `emax` 127), then the token `nullptr_t`,
     each with its inferred properties. The frame binds each domain by its schema's spelling (`[0]["Float16"]`;
     TypeScript `[0].get("std_bfloat16_t")`). Both packages export `define`.
132. **The ABI dialects**, `mbse.Expressions.SystemV.AMD64` and `mbse.Expressions.Arm.AAPCS64`
     (`@mbse/expressions/SystemV/AMD64`, `@mbse/expressions/Arm/AAPCS64`, in `package.json`'s exports and
     `deno.json`'s imports), each a singleton with no terms and no kinds, exporting `install`, `define` and `STANDARDS`;
     each `define` (`mbse.Expressions.SystemV.AMD64.define/1`, `mbse.Expressions.Arm.AAPCS64.define/1`) writes the
     types the C and C++ standards leave to the implementation, as the design's table lists them (Decided, Q): plain
     `char` signed on AMD64 and unsigned on AAPCS64, `wchar_t` `int` and `unsigned int`, `long double` and `_Float64x`
     x87's extended format (no `format`; `width` 80, `precision` 64, `emax` 16383) and `binary128`. Each dialect's
     schema declares an anonymous adjacency to `HasAbi` through `abi`, so that a holder naming as its ABI a dialect that
     is not one is refused by validation *(agent)*.
133. **`C.Domains.Types(value, path="C.Expressions")`** (TypeScript `new Types(value, path)`) *(agent)*: the types a C
     or C++ term reads, through its holder (`Terms.holder_of`): its own dialect's domains first, then those of the ABI
     the holder names (`abi`), each read once. `named(name)` gives a `CType`; `find(name)` None (null) where the holder
     names an ABI and neither defines the name; `label(ctype)` names a result. Its refusals are `ValueError`s:
     `'int' is not a type C defines, and its expression names no ABI` (or `Cpp`), and `'int' is not a type C or AMD64
     defines`; a lone term is refused by mbse-schemas' `TypeError`.
134. **`CType(kind, width, signed, format, label, domain, types)`**: the working value the arithmetic computes on,
     built from a stored domain (`boolean` gives `bool`, `integer` its width and signedness, `modulo` unsigned of width
     log2 of its modulus, `ieee754` `floating`, or `decimal` for radix 10; any other kind is not arithmetic); `format`
     IEEE 754's name or its parameters (x87's `(2, 64, 16383)`, TypeScript `[2n, 64, 16383]`); `domain` and `types`
     compared by nothing. It keeps `types`, the holder's lookup, beside `domain` *(agent)*: a type of C's own
     (`int8_t`) cannot reach the ABI through its domain, and the promotions need the ABI's `int`.
135. **The code type tables go** (Decided, K): `TYPES`, `Bool`, `Int`, `Double`, `UnsignedInt`, `Long` and
     `UnsignedLong`. `SIZE` is a plain `Opaque()`; `NULLPTR` stays a code token *(agent)*, nothing reading `nullptr_t`
     arithmetically, and `String` stays, a string's type being no stored domain (Decided, H, 4). `NAMES` lists C's and
     C++'s standard type names in the standard's order, which names a result (`int` before `int32_t`) *(agent)*.
136. **The rules take the types**: `promoted(ctype)` reads `int` through the type's `Types`; `common(a, b)` is None
     for a decimal type with a binary floating one; `of(value, types)` names a constant's type; `literal(attributes,
     language, types)` gives a type for any number or bool (a value's own `int`, `double` or `bool` included), None only
     for no value or an int no type holds; `out_of_range(attributes, language, types)` (`outOfRange`); `arithmetic(names)`
     gives a name, a single name that is no keyword itself (`my_t`); `Expressions.problems(node, types, ...)` takes
     `types` second; and `Expressions` gains `cast_type(name, types)` (`castType`), `truth(language)`, `size(language)`
     and `untyped(value)`.
137. **What reads a type from the store**: a literal's type and its range check, a lookup's failure in validation a
     problem and in inference and evaluation raised *(agent)*; a cast's target, where a name C's keywords spell must be
     defined and a single identifier neither dialect defines is a program's own type, not arithmetic *(agent)*; `bool`
     for comparisons, `&&`, `||`, `!` and C++'s `noexcept`, and `size_t` for `sizeof`, `alignof` and `sizeof...`,
     through `Kind.typed`; and evaluation of literals, variables, members, elements, calls and the promotions. The
     `_FloatN` and decimal types, and `L'a'`, now evaluate in their formats *(agent)*; a decimal literal's value is held
     as the binary64 float its literal holds (`0.1df` is `0.1000000`) *(agent)*; a decimal with a binary floating
     operand is refused (`invalid operands to binary + ('_Decimal32' and 'double')`; inference: `+ cannot take
     (_Decimal32, double)`). A floating suffix the language does not write gives `Anything`, and `_Float128x`, which
     neither ABI provides, is refused by name *(agent)*. A character literal with an encoding prefix is typed by the
     ABI's types; a prefix no language has stays an `OfTypes` *(agent)*. C++'s literals are typed by C++'s names
     (`1.0f16` a `std::float16_t`); C++'s `df` is unknown.
138. **`HasAbi`'s unique clause is `uniques("abi")`**, in both languages: in mbse-schemas `unique(S)` says S is
     determined by the other links, so a holder names one ABI at most. The design's `unique [expression]` had let one
     holder hold two.
139. **Every caller installs and defines C, Cpp, AMD64 and AAPCS64** after the standard dialects, and names an ABI on
     its C and C++ holders: the suites' setups and `term` helpers (05, 06, 07, 09), which name AMD64 by default
     *(agent)*, 07's on every holder; CONF-04 and the corpus, which gains `c_domains`, `cpp_domains`, `amd64_domains`
     and `aapcs64_domains`; the toolkit's `cold_chain`; tutorial 8, which names AMD64 and gains a step showing
     `(char)200` under both ABIs *(agent)*; and the skill. A C or C++ term evaluated or validated alone, or under a
     holder naming no ABI, is refused where it reads a type.
140. **The framework's links between dialects**, for the user's review (Decided, "The links between dialects"):
     `Expressions.Framework.HasAbi(expression, abi)` and `Expression`'s adjacency `abi` (item 138), added by the
     framework's install *(agent, its names)*; `Terms.holder_of(value)` (`holderOf`), a term's holding `Expression`
     found by its owners *(agent)*; and `Framework.Domains.domains(dialect)`, a dialect's domains by name, which C's,
     C++'s and SystemVerilog's lookups read. IEEE 754's kind gains `width`, inferred, written on every `ieee754`
     domain *(agent)*; `Ieee754.FORMATS` gains `decimal32`; and `Ieee754`'s operations take a format by its name or,
     where IEEE 754 names none, by its radix, precision and emax (`parameters`, `Format`), its values text *(agent)*.
141. **SystemVerilog's kinds and schemas.** Its install adds the kind `bit`, IEEE 1800's 2-state integral
     (`Expressions.SystemVerilog.Expressions.OfBit`: `width`, `signed`; inferred `least`, `greatest`, `ordered`), beside
     `logic`, and its 2-state domains' schemas, each a `Schemas.OfAny` of the scalar it narrows (`bit`, `byte`,
     `shortint`, `int` and `longint` of ints, `real` and `shortreal` of floats). A 4-state type has no schema: no basic
     scalar holds x or z.
142. **`SystemVerilog.define`** (`mbse.Expressions.SystemVerilog.Expressions.define/1`, exported by the package), run
     after the installs, idempotent: the singleton owns by name, in order, `logic`, `reg`, `integer`, `time` (kind
     `logic`), `bit`, `byte`, `shortint`, `int`, `longint` (kind `bit`), each with `least`, `greatest` and `ordered`,
     and `real`, `shortreal` (IEEE 754's `binary64` and `binary32`, with `width`), each 2-state one related to its
     schema; `reg` its own domain, of `logic`'s properties.
143. **SystemVerilog's type table goes** (Decided, K): `Domains.TYPES`, `Real`, `Integer`, `Bit`, `Longint` and
     `Expressions.CASTS`. `Domains.named(store, name)` *(agent)* reads the type SystemVerilog defines by `name` as an
     `SvType` of its kind's properties, labelled with its name and keeping its domain (`SvType.domain`, compared by
     nothing) *(agent)*; a name it defines none by is refused, `'int' is not a type SystemVerilog defines` *(agent)*.
144. **What stays code** (Decided, 2): `SvType`, `Logic`, `vector`, `common` and the signatures. `Domains.of(value)`
     names a constant's type *(agent)*; `common`'s `real` for a `shortreal` among integrals is read from the store of
     that operand's domain *(agent)*; `===`'s and `!==`'s `bit` is named from the store by the `binary` kind's `typed`
     *(agent)*.
145. **Through the holder, only where a named type is read** *(agent)*: validation (a cast naming a type, its refusal
     `'word' is not a type SystemVerilog defines`, replacing "a cast's type must be a built-in type"), inference (an
     unsized constant's type and a cast's through `Kind.typed`; `domain_of` gives `Anything` for a constant no type
     holds) and evaluation (every named type it computes in, each read once per evaluation). A lone term that reads
     none (`4'b1010 & 4'b0110`) is read as before.
146. **Every caller runs `SystemVerilog.define`**: the suites' setups, the toolkit, the corpus's store (for its
     `systemverilog_domains` case and CONF-04's validation of the `systemverilog` case's `byte'(...)`), and the skill.
147. **Tests**: DOM-20 (new), DOM-18 (the kind `bit`), FRM-01, DIA-13, DIA-14, the corpus's `systemverilog_domains`
     and CONF-04.
148. **Breaking**, in 0.9.0: the removed exports, `Domains.of`'s result, SystemVerilog's define required to read a
     named type, a lone term refused there, and the cast's message.
149. **Python3's, TypeScript5's, MATLAB's and Excel's stored domains.** Each gains a `define`
     (`mbse.Expressions.<path>.define/1`), run after the installs, idempotent, exported by its package, writing its
     domains owned by name, each named as its language names its type, each but a token's related to its schema
     (`Expressions.<path>.<name>`, an `OfAny` of the scalar it narrows): Python3's `bool`, `int`, `float`, `str`,
     `bytes` and the tokens `NoneType` and `ellipsis`; TypeScript5's `boolean`, `number`, `bigint`, `string` and the
     token `null`; MATLAB's `double`, `logical` and `string`; Excel's `number`, `logical`, `text` and `error`, its
     `members` the fifteen error values in `ERROR.TYPE`'s order then those added since *(agent)*. Their evaluators and
     inference are unchanged: their code domains stay inference's `OfTypes`, CAP-232's to replace *(agent)*.
150. **Two new kinds, each its dialect's own** *(agent)*: MATLAB's `string` (`OfString`) and Excel's `text`
     (`OfText`), UTF-16 code units as TypeScript5's `string`, each with `ordered`; MATLAB's install so gains its union
     of kinds, the branch `matlab`; Excel's lists `text` before `error`.
151. **An Excel error's schema narrows `str`**, its value its code, as Excel's evaluator holds one *(agent)*.
152. **Smaller choices** *(agent)*: a domain's schema keeps its language's spelling; MATLAB's and Excel's numbers narrow
     `float`; TypeScript5's `bigint` narrows `int`; Excel's error codes are written in its `define` alone.
153. **Tests**: DOM-21 (new), DOM-18 (MATLAB's union, Excel's `text`), FRM-01, and the corpus's `python3_domains`,
     `typescript5_domains`, `matlab_domains` and `excel_domains`, its data cases listed in `DOMAINS` *(agent)*, which
     CONF-04 reads.

## Settled in domains as data's stage 4, for the user's review

Built in domains as data's stage 4 (#31), from the user's decisions now recorded in mbse-basis [CAP-268: standards as tagged data](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-268.md#decided) ("Standards as tags", stage 6's Q10, and "Standards as tagged data, a stage of its own"); each choice where they were silent is
marked *(agent)*. A breaking change, in 0.9.0, a
breaking release anyway.

154. **The model**, added by the framework's install *(agent, its names and shape)*:
     `Expressions.Framework.Standard`, a reference object, one edition, its properties `bodies` (by reverse-domain
     name, `["org.iso", "ch.iec"]`), `number`, `revision` (a value of `Expressions.Framework.Revision`, the union of
     `year`, `edition` and `version`) and `names` (its common names), each optional, and its adjacencies `dialect`
     (its owner) and `kinds`; `Expressions.Framework.Covers(dialect, standard)`, its property `designation`, unique
     `[dialect, designation]` and `[standard]`, through which a dialect owns each edition it covers by its designation
     as its standards body writes it (`dialect.standards({"designation": "ISO/IEC 9899:2011"})`), as `Defines` owns a
     domain by its name; and `Expressions.Framework.HasStandard(kind, standard)`, a set, linking an edition to each
     kind's schema it has, through `Schemas.OfObject`'s extension adjacency `standards`, as `Schemas.OfAny` has
     `domain`. Every dialect's schema gains the adjacency `standards`, beside `domains` and `operations`.
155. **The reading interface**, `Framework.Standards`, new *(agent)*: `standards(dialect)`, a dialect's editions by
     designation; `designation_of(standard)` (`designationOf`); `tags(standard)`, its designation then its common
     names; `find(dialect, tag)`, the edition whose designation or common name is `tag`, or None (null), so either
     kind of reference finds it; `properties(standard)`, as `Domains.properties` reads a domain's, a container a tuple
     (an array) and its revision its branch and its value (`("year", 2011)`; TypeScript `["year", 2011n]`);
     `kinds(standard)`, its kinds' schemas; and `of(dialect, kind)`, the editions of a dialect that have a kind. A
     kind's schema reads the same entries from its side through `standards` (FRM-13 reads them through
     `Builders.OfObject.Builder(schema, False, store)`).
156. **Each define writes its dialect's editions**, owned by designation, with their formal reference's parts and common
     names, and, where the dialect has terms, the kinds each has, from the table its kinds' `standards` came from, now
     the define's *(agent)*: ISO/IEC 11404:2007, IEEE Std 754-2019 and IEEE Std 1164-1993, each its bodies, number and
     year; The Unicode Standard, its body alone; the AMD64 psABI, its title alone; AAPCS64, its title, Arm's body and
     its abbreviation `AAPCS64` as its common name; C's ISO/IEC 9899:2011, 2018 and 2024 (`C11`, `C17`, `C23`), every
     kind in each but `constant`, C23's alone; C++'s ISO/IEC 14882:2017, 2020 and 2024 (`C++17`, `C++20`, `C++23`),
     every kind in each but C++20's four, in C++20 and C++23 alone; Python 3.0 to 3.15, the Python Software
     Foundation's (`org.python`), each its version and the kinds it has from the version each arrived in (`_SINCE`:
     `yield from` 3.3, `await` 3.5, an f-string 3.6, `:=` 3.8, a t-string 3.14); TypeScript 5.0 to 5.9, Microsoft's,
     each every kind. An extension and invalid syntax are in none. A revision, a number or a body is held only where
     the designation or the code names one *(agent)*: none is invented for Unicode, the psABIs or AAPCS64's document
     number.
157. **A define's frame binds each edition** *(agent)*: a dialect covering one as `standard`; one covering several, each
     by its common name or its published name spelled as an identifier (`C11`, `Cpp17`, `Python_3_8`,
     `TypeScript_5_0`).
158. **What goes**, in both languages: every module's `STANDARDS` and its package's export of it, `Terms.Kind`'s
     `standards` (its option, in TypeScript), the `standards` argument of C's `kinds(...)`, which C++ shares, and C's,
     C++'s, Python3's and TypeScript5's tables of standards by kind (`_C_STANDARDS`, `_STANDARDS` and `_SINCE_20`'s
     names, `_since`, `_ALL`), each now the define's table. `EXTENSIONS` stays.
159. **SystemVerilog, Patterns, MATLAB, Excel and LaTeX cover none** *(agent)*: their code names no standard.
     SystemVerilog's editions are stage 6's, which records them in this model (stage 6's Q10, mbse-basis [CAP-268: standards as tagged data](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-268.md#decided), "Standards as tags"):
     *superseded* for SystemVerilog by item 177, its six dialects covering IEEE 1364's and IEEE 1800's editions.
160. **The corpus** *(agent)*: each data case that writes a dialect's singleton as one document now holds its `Covers`
     entries; a new data case, `standards` (`STANDARD`), writes C23's edition, ISO/IEC 9899:2024, as one document of
     `Expressions.Framework.Standard`, pinning an edition's properties and its kinds byte for byte; CONF-04 reads both
     back.
161. **Tests**, under their IDs in both languages: FRM-13, new (standards as data, its model, its reading interface,
     each edition's tags and properties, each kind's editions); FRM-12's assertions of `STANDARDS` and `Kind.standards`
     moved there, its title no longer naming standards; FRM-01 (`standards` among each dialect's adjacencies); DOM-17
     and DOM-19 (each standard and ABI dialect's edition read from the store); CONF-04 (each data case's editions, and
     the `standards` case); SKL-03's count of links follows the skill.

## Settled in stage 6 (SystemVerilog), for the user's review

Built as the user decided stage 6 (its principles, Q1 to Q12 and the namespace, now recorded in mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided) and
[CAP-231: the SystemVerilog expression dialect, complete](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-231.md#decided)) and as stage 6's *Design* planned it; each choice
where they were silent is marked *(agent)*. The core (162 to 179) was built first, then the slang data (180 to 186),
then the four sublanguages in parallel (Patterns 187 to 191, Assertions 192 to 197, Constraints 198 to 203,
Preprocessor 204 to 209), then the coordinator's decisions (210 to 213). A breaking change, in 0.10.0: SystemVerilog's
17 constraint kinds are replaced by IEEE 1800-2023's.

### The core

162. **A sublanguage's dialect is named by its family too** *(agent)*: `Terms.SUBLANGUAGES` (`Types`, `Patterns`,
     `Assertions`, `Constraints`, `Preprocessor`, `RegExp`) and `Terms.dialect_name` (`dialectName`): a path whose own
     name is one of them is named with its family (`SystemVerilog Types`).
163. **`Terms.dialect_tag(name)`** (`dialectTag`) *(agent)*: the name lowercased, a space an underscore
     (`systemverilog_types`); `Dialect.tag` uses it, and no existing tag changes.
164. **`Terms.Dialect(..., reads=callable)`** *(agent)*: a callable of no arguments, called once on first use, giving
     the dialects whose terms this one reads, so that the six packages import each other without a cycle;
     `Dialect.reads()` returns a tuple. It is code that reads terms, not data naming what a dialect uses: not a reason
     to reinstate `Uses` (mbse-basis [CAP-098: dialects over one framework](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-098.md#decided), "No `Uses`").
165. **`Dialect.kind_named(tag)`** (`kindNamed`) *(agent)*: its own kind, else the first a read dialect declares; else
     "<Dialect> has no kind 'x'".
166. **Reading another dialect's terms** *(agent)*: `kind`, `validate`, `infer` and `make` delegate a term of a read
     dialect's `Term` to that dialect; a tag a read dialect declares inside this dialect's own union is read by that
     kind; any other dialect's term is refused with the message it had ("a Patterns call is not a SystemVerilog term").
167. **`Terms.is_binder(schema)`** (`isBinder`) *(agent, for review)*: `Framework.Let` or a refinement of it;
     validation, inference and `Symbolics.free` read a binder's bound names from its kind's `scopes`, and `Let`'s
     `name` is unset on SystemVerilog's binders, which bind names they do not write themselves.
168. **Installs in any order** *(agent)*: each of the six names the others' `Term`s and helpers by name, creating any
     that is not yet installed; an empty union fails mbse-schemas' validation ("a union needs at least one branch"),
     and none is empty after the six installs. Documented in the `Expressions` module's docstring.
169. **The `Term`s, as the installs leave them** *(agent)*: `Expressions.Term` has 41 branches (its 38 kinds, `error`,
     `missing`, then the Preprocessor's `macrousage`); `Types.Term`, `Patterns.Term`, `Assertions.Term` and
     `Constraints.Term` each `Expressions`' branches, their own kinds, then `macrousage`, Assertions' with Constraints'
     `distexpression` before it, Constraints' with the Preprocessor's directives and `comment` after it;
     `Preprocessor.Term` its own kinds, `error` and `missing`, and none of `Expressions`' (DIA-27).
170. **Literals** *(agent)*: `literal` refines the framework's, adding `base`, `signed`, `separators`, `unit` and
     `triple`; `constant` holds exactly one of `singleton`, `fill` and `bits` (with `size`, `signed`, `base`, `text`,
     `problems`); `SPELLING` is `text`, `problems`, `separators` and `triple`; an unsized based literal is unsigned, an
     unsized vector 32 bits.
171. **Names** (Q4): `nameexpression`, and no `variable`, as for C++; the `Name` union is `identifier`, `scopedname`,
     `localname`, `parameterizedname`, `interfacetypename`, `interfacemethodname`, `unitname` and `superexpression`;
     identifiers are checked as mbse-programs checks them ("'2x' is not an identifier", escaped identifiers accepted),
     a system call's name too ("'$' is not a system task or function name"); a choice among a few gives mbse-programs'
     message ("RangeSelect.operator cannot be '::'").
172. **Binders** *(agent)*: `arraymethodwithexpression` refines `Let` (its `value` the call, its `body` the `with`
     expression); its iterator is the call's one `nameexpression` argument, else `item`, bound in both; a `matches`
     binds through `Patterns.bound_names` (`boundNames`), which `conditionalexpression`'s and
     `predicateexpression`'s scopes read.
173. **Where a sublanguage stands**: `Types.Term` at a cast's type, a system call's arguments, a parameterized name's
     parameters, an assignment pattern's type and a pattern item's key; `Assertions.Term` at a call's arguments;
     `Patterns.Term` at a `matches`' pattern; `Constraints.Term` at `randomize() with`'s items.
174. **Writers**: `literal` (a native; a bool refused), `vector(bits, size, signed, base)`, `identifier`, `unary`,
     `binary`, `conditional`, `concatenation`, `replication(count, *items)`, `select` (`indexexpression`), `range_`
     (`rangeselect` `:`), `inside`, `span` (`valuerange`), `cast(type spec | width)`, `member`, `call` (a `$` name a
     `systemcall`), `method(array, name, *args)` and `iterate`.
175. **Evaluation keeps what it evaluated before** (Q11) *(agent)*: every other kind is refused by its owner's name,
     `NotImplementedError` ("SystemVerilog Types structtype is not evaluated"); a cast's width under 1, "a cast's width
     must be positive, got 0".
176. **Printing** *(agent)*: `Expressions.Text.Printer` ports mbse-programs' `_Printer`; the family's printer merges
     each sub-module's `TEXTS`, `PRECEDENCE` and `INLINE`; invalid syntax is printed as written, an error with no text
     refused, "<dialect> error has no text to print"; a literal or a constant with no value, "... has no value to
     print". `Printer.inline` puts a space between parts, none at a line's start or end, as mbse-programs does (the
     Preprocessor's change).
177. **Editions** *(agent)*: `Expressions.EDITIONS`, 8 of them (IEEE Std 1364-1995, 2001 and 2005, IEEE Std 1800-2005,
     2009, 2012, 2017 and 2023), body `org.ieee`, revision the year, common names `Verilog-1995` ...
     `SystemVerilog-2023`, frame symbols `Verilog_1995` ...; `SINCE` maps a kind to its edition's index (3 is IEEE
     1800-2005); `editions(every, since, first)`. `Expressions`, `Types` and `Preprocessor` cover all eight; `Patterns`,
     `Assertions` and `Constraints` the five of IEEE 1800; each lists only its own kinds.
178. **`HELPERS`** in each dialect's module *(agent)*: its own helper schemas' names, as the slang data names them.
179. **Completeness** *(agent)*: DIA-29 checks each of the six exactly: the kinds and helpers slang's syntax kinds map
     to are each dialect's own, but `missing` (Expressions') and `disabledtext` and `comment` (the Preprocessor's), which
     no syntax kind has.

### The slang data

`grammars/systemverilog-slang.json` lists slang's 533 syntax kinds (pyslang 12.0.0, as mbse-programs pins it), each
mapped where mbse-programs' `_Reader.py` builds the node: 229 mapped, 304 not.

180. **An entry may hold kinds and helpers together** *(agent)*, as the C files do: `IdentifierName` (`nameexpression`
     and `Identifier`) and `ScopedName` (`nameexpression`, `memberexpression` and `ScopedName`, `LocalName`,
     `InterfaceTypeName`, `InterfaceMethodName`); an entry is `not` alone, or kinds and helpers.
181. **A kind several dialects use is written under the dialect that defines it** *(agent)*:
     `Constraints.distexpression`, `Preprocessor.macrousage`, `Expressions.error`.
182. **Literals** *(agent)*: `IntegerLiteralExpression`, `RealLiteralExpression`, `TimeLiteralExpression` and
     `StringLiteralExpression` are `literal`; `IntegerVectorExpression` `literal` and `constant`;
     `UnbasedUnsizedLiteralExpression` and `NullLiteralExpression` `constant`; `$` `dollarexpression`.
183. **Types' helpers** *(agent)*: `VariableDimension` maps to the five `Dimension` helpers (a dimension's specifiers
     not); `Declarator` to `VariableDeclarator` and `EnumMember`.
184. **Arguments and names** *(agent)*: `EmptyIdentifierName`, `EmptyPortConnection` and `EmptyTimingCheckArg` are
     `emptyargument`; `NamedPortConnection` and `NamedParamAssignment` `namedconnection`; `ConstructorName` and the four
     array methods' names `Identifier`; `ClassName` `ParameterizedName`; `UnitScope` `UnitName`; `LocalScope` not.
185. **Clocks** *(agent)*: `EventControlWithExpression` and `ImplicitEventControl` are `EventControl`,
     `SignalEventExpression` `EventExpression`; a statement's timing control not.
186. **Wrappers are not expressions** *(agent)*, each reason naming what holds its content, in the C files' style;
     `NonblockingAssignmentExpression` and `TimingControlExpression` are statements' parts. Uncertain, for review:
     `BadExpression` as `error`; `ConditionalPattern` as `matchesexpression`; `VoidCastedCallStatement`, `Delay3` and
     `OneStepDelay` listed not, though mbse-programs' reader builds a term at them.

### Patterns (12.6)

187. **Its kinds** (stage 6's *Design*): `variablepattern`, `wildcardpattern`, `taggedpattern`, `structurepattern`,
     `patternmember` and `parenthesizedpattern`; `patternmember` is a kind in its `Term` *(agent)*, so `HELPERS` is
     empty, a member's name `Expressions`' `Identifier`; `parenthesizedpattern` holds `pattern` (Q5).
188. **Every kind from IEEE 1800-2005** *(agent)*: `SINCE` gives each 3.
189. **What a pattern binds** *(agent)*: no pattern kind refines `Let`; the `matches` that holds it binds through
     `bound_names`, its variables' names (read through `Terms.name_of`), and binds nothing from invalid syntax.
190. **Printing** *(agent)*: no precedence entries; a constant pattern is printed unparenthesized.
191. **Tests**: suite SVP (12, nine cases), and FRM-02's sample of every kind.

### Assertions (clause 16)

192. **Its `Term`** *(agent)*: `Expressions`' branches, its 17 kinds (`SEQUENCES`, `PROPERTIES`, `propertyspec`,
     `cyclerange`), Constraints' `distexpression` and `macrousage`; `HELPERS` `DelayStep`, `PropertyCaseItem`,
     `EventControl` and `EventExpression`.
193. **Where its terms are subterms** *(agent)*: what IEEE 1800 calls `expression_or_dist` holds `Assertions.Term` (an `if`'s and a
     `case`'s expressions and its items', an abort's condition, `disable iff`); a match item, a cycle range's bounds and
     an event's expression and condition `Expressions.Term`.
194. **A delay sequence's steps are pairs** *(agent)*: each `DelayStep` a delay and a sequence ("a delaysequence needs a
     sequence 0"); operators, keywords and edges are checked with mbse-programs' messages; every kind is an
     application, opaque, and none binds.
195. **Editions** *(agent)*: `SINCE` gives `strengthproperty`, `abortproperty` and `caseproperty` IEEE 1800-2009 (4):
     14 kinds in IEEE 1800-2005, 17 after; Constraints' `distexpression` in its `Term` is in none of its editions.
196. **Printing** *(agent)* ports mbse-programs' `property_text`: precedence `REPEAT` to `TEMPORAL` (-1 to -14),
     exported from `Assertions.Text`, `throughout`, `iff`, `until` and the implications right-associative; a delay is
     printed bare after `##` for an integer literal, a vector constant, a name, a parenthesized expression or a macro
     usage, else parenthesized; a lone cycle range `low:high`; `@(*)` with no events. An operator outside the table
     raises as the core's `BINARY` does (a `KeyError` in Python, `undefined` in TypeScript).
197. **Tests**: suite SVA (13, eight cases), and FRM-02's sample of every kind.

### Constraints (18.5)

198. **Its `Term`** *(agent)*: `Expressions`' branches, `constraintblock`, `expressionconstraint`,
     `implicationconstraint`, `conditionalconstraint`, `foreachconstraint`, `solvebeforeconstraint` (item 211),
     `disablesoftconstraint`, `uniqueconstraint` and `distexpression`, then `macrousage` and the Preprocessor's
     directives and `comment`; its install adds `distexpression` to `Assertions.Term`. `HELPERS` is `DistItem`;
     `OPERATORS` `:=` and `:/`; it exports `problems` and `loop_variables` (`loopVariables`).
199. **`foreachconstraint` refines `Let`** (Q8) *(agent)*: its array is `Let`'s `value`, an `Expressions` term, its body
     `body`, a Constraints term, its properties in the order `name`, `value`, `body`, `variables`, `name` unset; it binds
     its identifier variables in its body alone (scopes: none, then its variables); a loop variable is the new helper
     union `LoopVariable`, an identifier or an `emptyargument` for a dimension it skips.
200. **A distribution's items** *(agent)*: a `DistItem` with no value is `default`, with neither operator nor weight
     weighs 1; "DistItem.operator cannot be 'x'", "a DistItem has both an operator and a weight, or neither", "a default
     DistItem weighs its values with :/"; ranges are `Expressions`' `valuerange`.
201. **Editions** *(agent)*: `SINCE` gives `disablesoftconstraint` and `uniqueconstraint` IEEE 1800-2012 (5); a feature
     within a kind (`soft`, 2012; a default distribution item, 2023) is not recorded.
202. **Printing** *(agent)*: each on one line, as `randomize() with` writes it, a block through `inline`;
     `distexpression`'s precedence is a relational operator's, its value printed at it, and `INLINE` ends it with `;`. A
     `missing` item prints as an empty part (`{ x;  }`), as SVC-08 asserts.
203. **Tests**: suite SVC (14, eleven cases), and FRM-02's sample of every kind.

### Preprocessor (clause 22)

204. **Its `Term`** *(agent)*: `macrousage`, `includedirective`, `definedirective`, `undefdirective`,
     `timescaledirective`, `defaultnettypedirective`, `ifdefdirective`, `disabledtext`, `otherdirective` and `comment`
     (`TAGS`), then `error` and `missing`; it exports `DIRECTIVES`, `NET_TYPES` and `problems`; `HELPERS` is
     `ElsifDirective`. Its install adds the directives and `comment` to `Constraints.Term`; a directive's branches hold
     `Constraints.Term`, its condition `Expressions.Term`.
205. **What it binds** *(agent)*: a condition's macros' names, within that condition alone (`Kind.scopes`); nothing
     refines `Let`.
206. **Checks** *(agent)*: a macro usage, a define and an undef need a name, an include a path, a timescale its unit and
     precision, a default net type a net type, disabled text and any other directive a text;
     "DefaultNettypeDirective.net_type cannot be 'x'", "an IfdefDirective has a name or a condition", "an
     IfdefDirective's condition is in parentheses", "an IfdefDirective's condition has macros' names, !, &&, ||, -> and
     <-> only", and the same of an `ElsifDirective`. A comment's text may be empty or absent, printed `//`.
207. **Editions** *(agent)*: all eight, every kind in each (`SINCE` empty); features not recorded.
208. **Printing** *(agent)* follows mbse-programs' directives, comments and `inline`: items as written, an expression
     held as a constraint ended by `;`; `INLINE` writes a directive on lines of its own and a line comment ending its
     line; a macro usage among constraints gets no `;`; "SystemVerilog Preprocessor ifdefdirective has no name or
     condition to print".
209. **Tests**: suite SVD (15, nine cases), and FRM-02's sample of every kind.

### The coordinator's decisions, and the merge

210. **A kind may hold several containers of terms** *(agent, the coordinator's decision 1)*: `Terms._parts` gives a
     kind's variadic properties as a tuple (each container of terms, or of pairs), read in declaration order; a term's
     arguments are its subterms, then each container's terms in turn, then its helpers'. Where a kind holds several, its
     form's attributes hold each container's size as a `Part` named by the container (`Part("solve", {}, 2)`), so that
     `make` puts each term back; a container given no size holds none, but the last, which holds the rest, and sizes
     that do not add up are refused ("an ifdefdirective's items, alternative hold 5 arguments, got 2"). `Node.lists`
     gives the terms by container (`Node.many` stays all of them); `_members(schema, name)` takes the container. A
     several-container kind's arguments are labelled by their container (`before 0`, `items 2`), one container's as
     before (`argument 0`). Every reader follows: validation, inference, `Symbolics`, printing and SystemVerilog's
     evaluator (its nodes read each container by name).
211. **Constraints' `solvebeforeconstraint`** (decision 1): `SolveBeforeConstraint{solve, before}`, each a container of
     `Expressions` terms, after `foreachconstraint`, in every edition of IEEE 1800 (no `SINCE` entry, as mbse-programs'
     `sv()`), checked as an application, printed `solve a, b before c;`.
212. **The Preprocessor's `IfdefDirective` in mbse-programs' shape** (decision 1): `negated`, `name`, `condition`,
     `items`, `branches`, `alternative` (the `else`'s items, a second container of terms) and `has_else`; the
     `ElseDirective` helper is gone, and slang's `ElseDirective` is listed as not an expression again, what
     `IfdefDirective` holds as its `has_else` and `alternative`. An `else` is printed where `has_else` is set, its items
     or none.
     Superseded by item 455: each branch a kind nesting the next in its `alternative`, as C Preprocessor's, with its
     `group`.
213. **A `matches` is refused before a conditional's branches are sized** *(agent, the coordinator's decision 2)*:
     SystemVerilog's evaluator sizes a conditional's condition first, so a `matches` there is refused by name ("SystemVerilog
     matchesexpression is not evaluated") rather than its consequence, which names what the pattern binds, raising
     `NameError`. SVP-08 asserts it.
214. **The corpus** *(agent)*: four cases, `systemverilog_patterns`, `systemverilog_assertions`,
     `systemverilog_constraints` and `systemverilog_preprocessor`, each a term of its dialect of every kind, written
     through the builders, its JSON byte-identical in both languages; `DIALECTS` names each one's dialect.
215. **Tests**, under their IDs in both languages: DIA-13 and DIA-14 rewritten; DIA-15 and DIA-19 adjusted; DIA-27 to
     DIA-29 new (DIA-29 checking all six dialects complete); FRM-01, FRM-02 (a sample of every kind of each of the six),
     FRM-04 (`_parts`' and `_members`' new shapes), FRM-11, FRM-12 (its title), FRM-13 (each dialect's `SINCE`);
     TRN-09, TRN-11; CONF-04 (`systemverilog_domains` lists 8 editions, and the four new cases); and the suites SVP,
     SVA, SVC and SVD.
216. **A constant described as `None` in refusal messages** ("SystemVerilog constant None of logic [7:0] ..."): open
     with the user then, left as it was; decided since, a constant's text shown (item 269).

## Settled in the retrofit, for the user's review

Built as [the dialects proposal](../dialects/README.md#stages) designed it (the retrofit), applying stage 6's decisions to the other
dialects (mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided), its rules where they were silent among that item's decisions by an agent); each choice where the design and the decisions were
silent is marked *(agent)*. The core (217 to 224) was built first, alone; then three groups in parallel, Python (225
to 235), TypeScript (236 to 245) and C and C++ (246 to 260); then the coordinator's merge and decisions (261 to 268).
The regular expression dialects (`Python RegExp`, `TypeScript RegExp`) and JSX waited on the user then (the design's Open, 1
and 2), decided since (item 268). A breaking change, in 0.10.0: the moved schemas' names, the binders' renamed properties, and the callers'
install lists.

### The core

217. **A binder binds by its role** *(agent)*: `Terms._lets(kind, record)` reads a term as a let only where its kind's
     role is `BINDING` and it has no `scopes`; a quantifier and an import refining `Let` bind by their roles, in
     validation, inference and `Symbolics.free`, and validation checks an import before the let reading.
218. **Every existing binder refines `Let`** (the design's table) *(agent, each mapping)*: Patterns' `quantifier`
     (`collection` → `value`), MATLAB's `arrayfun` (`array` → `value`) and `import`, Excel's `map` (`array` →
     `value`), Python3's `lambda`, comprehensions (`elt` → `body`), `dictcomp` (`value` → `body`), `namedexpr`,
     `import` and `importfrom`, TypeScript5's functions, arrows and classes, and C++'s `lambdaexpression` and
     `requiresexpression`; a refinement lists Let's properties first, and the writers keep their names and argument
     order.
219. **Let's empty subterms in a form** *(agent)*: every refined binder's form starts with Let's subterms, None where unset:
     `(None, body, ...)` for a comprehension or a lambda, `(value, None, ...)` for a named expression, `(None, None,
     ...)` for C++'s and TypeScript5's functions and classes; a translator's pattern may hold None for an empty subterm.
220. **Let's unset properties are optional** *(agent)*: a binder lists the Let properties it leaves unset in its
     kind's `optional`, which evaluation does not refuse when empty.
221. **An import's body is its last argument** *(agent)*: evaluation and the MATLAB and Python3 printers read it so; a
     prelude is an import whose body, its last argument, is a hole and its others empty.
222. **A refinement redeclares only the Let terms it holds** *(agent)*, each to its own dialect's `Term`; one it leaves
     unset stays `Expressions.Framework.Term`.
223. **Seven new dialects' installs, after their families'** *(agent)*: `Python Types`, `Python Patterns`, `TypeScript
     Types`, `TypeScript Patterns`, `C Types`, `Cpp Types` and `C Preprocessor`, each with its package, export,
     singleton, holder and `Terms.Dialect`; every caller installs and defines each after its family's dialect (FRM
     places them at the end). Python3 reads Python Types and Python Patterns; TypeScript5 reads TypeScript Types and
     TypeScript Patterns; C reads C Types and C Preprocessor; C++ reads Cpp Types and C Preprocessor; each new dialect
     reads its family's others; C Preprocessor reads C, C Types, C++ and Cpp Types (group C's, below). The two regular
     expression dialects are not built (the design's Open, 1).
224. **Tests**: DIA-30, new, a binder of every dialect refining `Let`, its properties and scopes; FRM-01, FRM-02, DIA-19,
     DIA-21, DIA-24, EVL, COL, PAR and TRN under their IDs where they write or read a renamed property; the corpus
     regenerated.

### Python (group P)

225. **Python Types' `Term` lists Python3's branches** (the design, API 169): every branch of
     `Expressions.Python.Python3.Term`, which Python3's install adds, then `typevar`, `paramspec`, `typevartuple` and
     invalid syntax; its own kinds in mbse-programs' shapes, a name a `str`.
226. **Python Patterns' kinds** (the design): mbse-programs' eight, `matchmapping` and `matchclass` each holding two
     containers (API 210), checked with mbse-programs' messages ("a MatchMapping needs a pattern for each key", "a
     MatchClass needs a pattern for each keyword", "a MatchOr needs two patterns"), and `ast`'s: an as pattern with a
     pattern needs a name *(agent)*.
227. **What a pattern binds** *(agent)*: `Patterns.bound_names` (`boundNames`), exported, its capture names wherever
     they nest, read by the `case` that holds it; none of its kinds refines `Let`.
228. **Editions** *(agent)*: Python Types covers Python 3.0 to 3.15, as Python3's, its kinds from 3.12; Python Patterns
     Python 3.10 to 3.15, every kind from 3.10; each lists its own kinds only.
229. **Printing** *(agent)*: each dialect's `Text` gives `TEXTS`, which Python3's printer dispatches to (the family's
     one printer, as SystemVerilog's); a pattern's precedence levels are numbers on the family's scale, the same in
     both languages; a type parameter with no name is refused ("PYT-07").
230. **No writers** *(agent)*: their terms are written through the builders; a type expression of Python3's kinds
     through Python3's writers.
231. **Evaluation** (Q11): each kind refused by its dialect's name ("Python Types typevar is not evaluated"); a type
     expression of Python3's kinds evaluates as Python3's.
232. **Exports** *(agent)*: each package exports `Expressions`, `Text`, `define` and `install`, and TypeScript's
     `@mbse/expressions/Python/Types` and `@mbse/expressions/Python/Patterns`.
233. **Completeness**: `grammars/python3-ast.json` gains `ast`'s `type_param` and `pattern` nodes, each mapped to a
     kind of its dialect, and `match_case` listed as a statement's part; DIA-20 checks both dialects exactly.
234. **The corpus**: `python_types` and `python_patterns`, each a term of every kind, written through the builders.
235. **Tests**: suites PYT (16, nine cases) and PYP (17, nine cases); FRM-01, FRM-02 (a sample of every kind of each),
     FRM-13 (their editions), DIA-20.

### TypeScript (group T)

236. **The moved schemas renamed** (the design, "Moving a union out of a dialect moves its schemas"):
     `Expressions.TypeScript.TypeScript5.Type` is `Expressions.TypeScript.Types.Term` and `...Pattern`
     `Expressions.TypeScript.Patterns.Term`, their kinds' schemas under `Expressions.TypeScript.Types` and
     `Expressions.TypeScript.Patterns`; a term's data, written by branch tags, is unchanged.
237. **A type's and a pattern's terms are terms, not helpers** *(agent)*: a property that holds the new dialects'
     `Term` holds subterms the framework reads as a kind's arguments (a container of terms, labelled by its property),
     where TypeScript5 had read some as helpers; so containers, labels and messages within types and patterns change
     ("typeAnnotation: ...").
238. **A value object of terms held alone is a helper** *(agent, a framework fix)*: `Terms._parts` (`parts`) reads a
     property whose schema is a pair of terms, held alone, as a helper (`TSTypeAnnotation`), as it read one held in a
     container; without it, TypeScript Types' annotations were read as subterms.
239. **An identifier in a type is never unbound** *(agent)*: `TypeScript Types` declares its own `identifier` kind, a
     type's name, which validation does not report as an unbound reference; the identifier check also validates a
     helper's types.
240. **An assignment's target is a reference** *(agent)*: a pattern's names in an assignment (`a.b = 1`) are references
     the scope binds, not names it binds; FRM-02's TypeScript sample names `person` accordingly, and FRM-11's text
     follows.
241. **Type parameters are optional** *(agent)*: a function type's, a constructor type's and a mapped type's type
     parameters may be empty, listed in their kinds' `optional`.
242. **Binders** (the design's table): `tsmappedtype` refines `Let` (`constraint` → `value`, `typeAnnotation` → `body`,
     its key bound in its name type and its type), `tsfunctiontype` and `tsconstructortype` (their type parameters and
     parameters within them); `tsconditionaltype` binds its `infer` declarations by its scopes.
243. **Editions** *(agent)*: TypeScript 5.0 to 5.9 for each, each listing its own kinds only; TypeScript5's editions
     list TypeScript5's kinds only, no longer the types' and patterns'.
244. **Exports and printing** *(agent)*: `@mbse/expressions/TypeScript/Types` and `.../Patterns` (and Python's
     packages), each exporting `Expressions`, `Text`, `define` and `install`; TypeScript5's printer merges the two
     dialects' `TEXTS`. `grammars/typescript5-estree.json` keeps its entries, which name kinds by tag, unchanged; its
     `concrete` entries name the two unions by their names before the move, `Type` and `Pattern`, as its description now
     says *(agent)*.
245. **Tests and the corpus**: suites TST (19, five cases) and TSP (20, four cases); DIA-21 to DIA-23, FRM-01, FRM-02,
     FRM-04, FRM-11 and FRM-13 under their IDs; the corpus's `typescript_types` and `typescript_patterns`.

### C and C++ (group C)

246. **The family's kinds read through one internal module** *(agent)*: `C.Expressions.Kinds` (both languages), which
     no dialect module of the family imports beside, holds what the family's dialects share (its identifier checks,
     `identifier_problems`, C++'s suffixes); `C.Expressions` re-exports it. It breaks the TypeScript import cycle the
     core found (C++'s module body reading C's constants at load), so that C Preprocessor imports C++'s modules.
247. **`enumerator` is a kind** *(agent, a deviation from the design, for review)*: the design made an enumeration's
     items a helper union (`EnumeratorItem`) and a directive's items a union of unions (`Item`), but the framework
     reads a helper union one level deep; so `enumerator` is a kind of C Types and of Cpp Types, an enumeration's
     `enumerators` hold its Types' `Term` (which lists the preprocessor's directives and `comment`), and a directive's
     `items` hold `Expressions.Framework.Term`.
248. **`EnumSpecifier`** (the design): keeps `body`, gains `enumerators` and `trailing_comma`; "an EnumSpecifier with
     enumerators has a body".
249. **A type is a subterm** *(agent, for review)*: a cast's, a compound literal's and a generic
     association's type, and C++'s, hold their Types' `Term` as a subterm (a cast's form's argument 0; a generic
     association a pair), so its problems are labelled ("type: invalid syntax 'int int'"); the required subterms drop
     `type`, and `base` and `trailing_return` join the optional ones; a generic selection's `type` is optional.
250. **C's type-name helpers move to C Types; C++'s stay** (the design's rule): 22 schemas move in C, as no C
     expression holds them; a C++ lambda's declarator holds parameters, so C++'s stay `Cpp Expressions`' and Cpp Types'
     `HELPERS` is empty.
251. **Editions** *(agent)*: C's and C++'s editions list their dialect's own kinds only (C23 lists 20).
252. **The preprocessor's shape** *(agent)*: an `alternative` is its `Term`'s subterm, checked to be a branch after another;
     its items are checked; an include holds a path or a macro, its directive among `INCLUDES`.
253. **What the preprocessor binds** *(agent)*: a conditional directive's macros' names within its condition alone,
     and an include's macro's; `defined`'s name is a macro's, not a reference; `macros` exported; nothing refines
     `Let`.
254. **The preprocessor's editions** *(agent)*: six, C11, C17, C23, C++17, C++20 and C++23 (`EDITIONS`); `SINCE` gives
     `elifdefdirective` C23 and C++23.
255. **One printer for the family** *(agent)*: `C.Expressions.Text`; `C.Types.Text`, `Cpp.Types.Text` and
     `C.Preprocessor.Text` give `ToText` through it; an enumeration printed as mbse-programs prints it.
256. **A cast reads its type** *(agent)*: C's evaluator reads a cast's argument 0, a Types term, and evaluates its
     argument 1; invalid syntax where the type stands is refused by its owner's name.
257. **Completeness** *(agent)*: `grammars/c-tree-sitter.json` and `grammars/cpp-tree-sitter.json` are rewritten in
     DIA-29's form, each entry's kinds qualified by its dialect's tag; DIA-26 is rewritten in DIA-29's style, checking
     each dialect's kinds exactly (its helpers not), but those no node type is, which each file lists (item 416).
258. **Where its terms are subterms** *(agent)*: C Preprocessor's install adds `definedexpression` and `pragmaexpression`
     to C's and C++'s `Term`, and its directives, `pragmaexpression` and `comment` to C Types' and Cpp Types' `Term`s;
     C's and C++'s `Term`s list `typeid` (their Types') and `definedexpression` and `pragmaexpression` (the
     preprocessor's) beside their own kinds (item 415).
259. **The corpus**: `c_types`, `cpp_types` and `c_preprocessor`, each of every kind, but `pragmaexpression` (item 417); `standards` regenerated (C23 lists
     20 kinds).
260. **Tests**: suites CTY (22), XTY (23) and CPD (24), nine cases each; FRM-01, FRM-02, FRM-11, FRM-13, DIA-24 (its
     title), DIA-26 (rewritten), CONF-04 under their IDs.

### The merge, and the coordinator's decisions

261. **Refusals and invalid syntax name the kind's owning dialect, everywhere** *(agent, the coordinator's decision)*:
     the groups differed, P and T naming the dialect that owns a kind ("Python Types typevar is not evaluated", as the
     design's example has it), C the dialect evaluating it ("C typeid is not evaluated"). `Terms.Dialect.owner(term)`
     (`owner`) gives the owner once, in the framework: the dialect whose `Term` holds the term, this one or one it reads,
     or, for a kind that `Term` lists and a dialect it reads declares, that dialect; a term of any other dialect, the
     dialect itself. The framework's `Interpreter` refuses invalid syntax (`ValueError`), a kind outside `evaluated`
     and a kind of a dialect it reads (`NotImplementedError`) by the owner's name, so Python3's and TypeScript5's
     interpreter subclasses go; `Terms.invalid_term_text(dialect, term)` (`invalidTermText`) prints invalid syntax by
     its owner, which the Python3, TypeScript5, SystemVerilog and C family printers use; C's cast and SystemVerilog's
     evaluator name the owner too. Invalid syntax within a helper, which holds no term, is named by the printing
     dialect *(agent)*.
262. **What changes with it** *(agent)*: "C Types typeid is not evaluated", "C Types error is not evaluated", "Cpp Types
     typeid is not evaluated", "C Preprocessor definedexpression is not evaluated" (from C's and C++'s evaluators
     alike), where C named itself; an identifier in a TypeScript pattern, TypeScript5's kind, is refused as
     "TypeScript5 identifier is not evaluated", where T named TypeScript Patterns, the union holding it; and a literal
     a TypeScript type holds, TypeScript5's kind, evaluates as TypeScript5's, as Python3's kinds in a Python type
     do, where T's subclass refused every term of TypeScript Types' and Patterns' unions. CTY-06, CTY-08, XTY-09,
     CPD-09, DIA-24 and TSP-02 assert the new messages, FRM-01 `owner` itself.
263. **Every new dialect is checked alike** *(agent)*: no skeleton remains, so FRM-01 checks each of the seven the same
     way: its package with its printer (`Expressions`, `Text`, `define`, `install`), its own kinds (`TAGS`, with
     TypeScript Types' own `identifier`, then invalid syntax), its holder naming its ABI, and its `reads`, each
     family reading the others, C Preprocessor reading C's and C++'s expressions and types.
264. **A dialect that reads others is checked against what it reads** *(agent)*: FRM-01 and FRM-02 read a sample's
     terms through the dialect whose `Term` holds each, and a dialect whose `reads` is not empty (SystemVerilog's six,
     Python's three, TypeScript's three, C, C++ and the C family's new three) has every kind of its own in its sample,
     where the groups had each written its own family's rule.
265. **The corpus's order** *(agent)*: the seven new cases after `systemverilog_preprocessor`, in the groups' order:
     `python_types`, `python_patterns`, `typescript_types`, `typescript_patterns`, `c_types`, `cpp_types` and
     `c_preprocessor`; JSON byte-identical in both languages.
266. **The skill** *(agent)*: its install list names every new dialect, each after its family's; the dialects reference
     gains the families' sublanguages as dialects and the binders as variations of `let`, linking the cases the groups
     proposed and TST-01, TST-03, TST-05, TSP-01, TSP-02 and DIA-30 (SKL-03: 518 links).
267. **Tests**: 203 cases in each language, with the same IDs in the same order: PYT, PYP, TST, TSP, CTY, XTY and CPD
     new, 54 cases; FRM-01, FRM-02, FRM-04, FRM-11, FRM-13, DIA-20 to DIA-26, DIA-30, CONF-04 and SKL-03 under their
     IDs.
268. **Open, with the user** then, each left as it was, and decided since (mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided), "Which regular expressions are dialects", "JSX
     stays `TypeScript5`'s" and "A constant in a refusal shows its text"): the regular expression dialects (the design's Open, 1), each a language's standard
     defines, "(b) ofc", built as items 271 to 310; JSX (Open, 2), which stays TypeScript5's; and a constant described as `None` in refusal
     messages (item 216), which shows its text (item 269).

## Settled with the user's answers on the retrofit, for the user's review

Built on the user's answers to the retrofit's fourth and fifth questions (mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided), "A constant in a
refusal shows its text", and [CAP-277: TypeScript's types and destructuring patterns as data](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-277.md#decided), "One name for what a
pattern binds"); each choice where they were silent is marked *(agent)*. The three regular
expression dialects (2) are built as items 271 to 310. A breaking change, in 0.10.0: TypeScript's `binding_names` is gone.

269. **A refusal shows a constant's text** (the retrofit's question 4, "4. yes"): `Terms.Kind`'s `shown(attributes)` gives what
     a refusal shows of a literal-role kind that holds no value, where a literal shows its value's `repr`; each
     dialect's `constant` sets it to its new `constant_text(attributes)` (`constantText`), the function its printer
     writes it with *(agent)*: its text as written (`text`), else its default spelling, Python3's `None`, `...` or a
     complex number as Python's `repr` writes it, TypeScript5's `null` or a regular expression (`/a+/g`), C's and
     C++'s `nullptr`, SystemVerilog's `null`, a fill or a vector in its base. So "SystemVerilog constant 8'd200 of
     logic [7:0] has no Patterns counterpart", where it was "constant None", "4'b10xz", "Python3 constant 2j of
     complex" and "C constant nullptr of nullptr_t"; a SystemVerilog constant that holds no value is refused as its
     printer refuses it ("SystemVerilog constant has no value to print"). SystemVerilog's default spelling moves from
     its `Text` to its `Expressions`, as does, in TypeScript, Python3's complex spelling, so that a kind reads it
     without importing its printer *(agent)*. TRN-05, TRN-08 and TRN-09 assert the messages. Since the regular
     expression dialects (item 289), a TypeScript5 constant with no `pattern` is written from its `regexp`:
     `constant_text(attributes, regexp)` takes the regexp's text from a callable its printer gives, as the module has
     no printer, and without one refuses ("a TypeScript5 constant with no pattern is written from its regexp, by its
     printer"); TypeScript5 has no translator, so no refusal shows one *(agent)*. TSR-07 asserts it.
270. **`bound_names` (`boundNames`), TypeScript's too** (the retrofit's question 5, "5 - yes as you suggested"): `TypeScript.TypeScript5.Nodes`',
     `TypeScript.TypeScript5.Expressions`' and `TypeScript.Patterns.Expressions`' `binding_names` (`bindingNames`)
     is renamed `bound_names` (`boundNames`), the name `Python.Patterns`, `SystemVerilog.Patterns` and
     `C.Expressions.Kinds` give what a pattern binds, with no alias; its callers, tutorial 8 (T08.2) and
     [Equivalence](../../EQUIVALENCE.md) follow. DIA-21 and TSP-02 under their IDs.

## Settled in the regular expression dialects, for the user's review

Built as [the dialects proposal](../dialects/README.md#stages) designed them (the retrofit's regular expressions, and *Cpp RegExp*), on the
user's answer (2026-11-12), "(b) ofc" (mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided), "Which regular expressions are dialects"): every regular expression a language's standard defines is a dialect, its library's included.
Three groups built in parallel, Python (271 to 282), TypeScript (283 to 292) and C++ (293 to 301); then the
coordinator's merge and decisions (302 to 310). Each choice where the design and the decisions were silent is marked
*(agent)*. Numbered after 269 and 270, which mbse-expressions#39 adds.

### Python RegExp (group PR)

271. **Its kinds** *(agent)*: the design's, `pattern`, `alternative`, `group`, `capturinggroup`, `quantifier`,
     `characterclass`, `characterclassrange`, `characterset`, `character`, `assertion` and `backreference`, then
     Python's own `conditional`, `atomicgroup` and `flags`, and one beyond the design's list, `comment` (`(?#...)`), which
     `re`'s parser skips, kept so that a pattern prints as written; then invalid syntax. No helpers. Tags as regexpp's
     node types, lowercased; each kind a value object `Expressions.Python.RegExp.<Kind>`.
272. **Its properties, regexpp's names** *(agent; as harmonized, item 302)*: `alternatives`, `elements`, `name`, `min`,
     `max`, `greedy`, `element`, `negate`, `setKind`, `assertionKind`, `raw`, `value` and `ref`; Python's own
     `possessive`, a conditional's `ref`, `yes` and `no` (alternatives), a flags' `add` and `remove` (letters) and
     `alternatives` (none: a global `(?i)`; some: a scoped `(?i-m:...)`), and a comment's `text`.
273. **A character is its spelling and its code point** *(agent)*: `raw` and `value` (an int); no `problems`, as no parser
     here writes one: validation checks that the spelling spells the value (`spells`: the character, a control escape,
     `\xhh`, `\uhhhh`, `\Uhhhhhhhh`, octal to `\377`, `\` before ASCII punctuation, and `\N{...}` by its form alone, as
     TypeScript has no Unicode name database); a character without a spelling prints in a default one (`spelling`),
     escaped as where it stands, within a class or not, a space and `#` escaped outside one so that verbose mode reads
     it. Every kind is an application of no domain known statically (`Opaque`), a character too, not a literal.
274. **Absent means the default** *(agent)*: a quantifier's `max` absent is unbounded, `greedy` absent greedy,
     `possessive` absent not; `min` required.
275. **Checks as `re`'s parser makes them** *(agent)*: its messages where it has one ("nothing to repeat", "multiple
     repeat", "min repeat greater than max repeat", "bad character range z-a", "unknown flag", "missing flag", "missing
     :", "bad inline flags: ...", "redefinition of group name ...", "unknown group name ...", "invalid group reference
     N", "global flags not at the start of the expression"), ours elsewhere (what each kind may hold, a choice among a
     few, a code point and its spelling, "a backreference needs a ref"). Groups and references are resolved at a
     `pattern`, the root; global flags must lead in every edition (3.11's rule, a warning before); `L` and `u` both
     accepted, a str or a bytes pattern being its string's; a lookbehind's width, the compiler's, is not checked.
276. **Printing in one layout** *(agent)*: every kind closed, at the family's primary level; a quantifier's shortest
     bounds (`{0,}` prints `*`); a numbered backreference before a digit in a group of its own (`(?:\1)0`); `\z` (3.14)
     prints `\Z`, as an assertion keeps no spelling.
277. **Reads** *(agent, the design's)*: each of Python's four dialects reads the other three, so `Python3`, `Python
     Types` and `Python Patterns` gain `Python RegExp` in `reads`, and the family's printer merges its `TEXTS`; Python3's
     evaluator refuses each kind by its dialect's name ("Python RegExp pattern is not evaluated").
278. **Editions** *(agent)*: Python 3.0 to 3.15, `atomicgroup` from 3.11; a feature within a kind not recorded (a
     possessive quantifier, 3.11; scoped flags, 3.6; `\N{...}`, 3.8; `\z`, 3.14).
279. **Completeness data** *(agent)*: `grammars/python3-re.json`, generated from each version's `sre_constants.py` (3.0
     to 3.10) and `re/_constants.py` (3.11 on) at its CPython tag: 86 codes, the design's three classes (`OPCODES` with
     `MIN_REPEAT` and `MAX_REPEAT`, `ATCODES`, `CHCODES`) and a fourth, the flags (`SRE_FLAG_*`), each mapped to kinds
     with the attributes it gives them (`setKind`, `assertionKind`, `negate`, `greedy`, `possessive`, a flag's
     `letter`) or listed `not`, the compiler's, with its reason; `unwritten` names the kinds no code writes, `pattern`
     and `comment`. PYR-09 checks it in both languages, and in Python against the running `re._constants`.
280. **Install lists** *(agent)*: wherever every new dialect is installed (FRM's `RETROFIT`, DIA's, TRN's, DOM's, the
     corpus), not in the suites that install part of the family (PAR, SVC, PYT, PYP); placed as item 305 has it.
281. **The corpus** *(agent)*: `python_regexp`, a term of every kind, a character with its spelling; placed as item 306
     has it.
282. **Tests**: suite PYR (18, nine cases); FRM-01 (the dialect, its package, `reads`), FRM-02 (a sample of every kind),
     FRM-11 (invalid syntax, its printer), FRM-13 (its editions), PYT-01 and PYP-01 (their `reads`) under their IDs;
     CONF over the new corpus case. PYR-07 and PYR-09 also run Python's `re` in Python
     ([Equivalence](../../EQUIVALENCE.md#deliberate-differences)).

### TypeScript RegExp (group TR)

283. **Its kinds, regexpp's node types** *(agent, the design's)*: `regexpliteral`, `pattern`, `alternative`, `group`,
     `capturinggroup`, `quantifier`, `characterclass`, `characterclassrange`, `classintersection`, `classsubtraction`,
     `classstringdisjunction`, `stringalternative`, `expressioncharacterclass`, `characterset`, `character`,
     `assertion`, `backreference` and `modifiers`, then invalid syntax; its helpers regexpp's two node types that are a
     kind's parts, `Flags` (a literal's) and `ModifierFlags` (a modifiers'). Each kind's properties in the order regexpp
     declares them; a property whose name is a keyword of Python or the framework's `kind` is renamed as mbse-programs
     renames typescript-estree's: `setKind`, `assertionKind`, and a flag's `isGlobal` *(agent)*.
284. **What regexpp derives is not kept** *(agent)*: a node's `parent`, `start` and `end`, a group's `references`, a
     backreference's `resolved` and `ambiguous`.
285. **A spelling, regexpp's `raw`, kept where the tree does not give it** *(agent)*: a leaf's (`character`,
     `characterset`, `backreference`), `Flags`' and `ModifierFlags`', and a quantifier's, whose `{0,}` its bounds do not
     tell from `*` (mbse-basis [PRI-023: domain representations](https://github.com/pitaman71/mbse-basis/blob/main/docs/PRINCIPLES.md#PRI-023)).
286. **A quantifier's `max` absent where it is unbounded**, regexpp's `Infinity` *(agent)*; a backreference's `ref` a
     group's number or its name (`OfAny` of an int and a str).
287. **Checks** *(agent)*: what ECMA-262's early errors its data can show (a quantifier's bounds, a range's order, a
     literal's flags each once, never both `u` and `v`, a modifiers adding or removing a flag, never both), and what
     each kind may hold (a range's ends characters, an expression class's expression an intersection or a subtraction);
     which kinds a mode allows (the `v` flag's classes in a literal without it), like which terms a subterm may be, is
     a constraint (mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided), "The framework's kinds with subterms stay shared").
288. **Editions** *(agent)*: ECMA-262's, the 5.1 Edition to the 16th as built, the 17th added by item 303, each by Ecma
     International's designation (`ECMA-262 6th Edition`), body `org.ecma-international`, number `262`, revision its
     edition (the 5.1 Edition's a version), common names as Ecma writes them (`ECMAScript 2015`, `ES2015`), frame
     symbols `ES5_1` ... ; `SINCE` gives the `v` flag's five kinds the 15th (ES2024) and `modifiers` the 16th (ES2025);
     a feature within a kind (a named group, a lookbehind, a property escape, ES2018) not recorded.
289. **TypeScript5's `constant` holds its `regexp`** (the design's) *(agent)*: a regular expression literal's `pattern`
     and `flags` as written and `regexp`, the `regexpliteral` they encode, absent where they do not parse, holding
     `Expressions.TypeScript.RegExp.Term` by name (either install creating it); validated with the constant, its problems
     labelled `regexp:`; printed from it where the constant has no spelling; that it is what `pattern` and `flags` spell
     is not checked, as a literal's `value` is not against its `text`. The constant's checks run through `Nodes.check`'s
     own, so that no branch of it goes unread. TypeScript5 reads TypeScript RegExp; nothing else holds one, a string
     given to `new RegExp` being a string (mbse-basis [PRI-025: never guess the schema](https://github.com/pitaman71/mbse-basis/blob/main/docs/PRINCIPLES.md#PRI-025)).
290. **Printing** *(agent)*: by the family's printer; a node with a spelling as written; a quantifier as written where
     its spelling begins with its element's text, else in its shortest form; a character with no spelling as itself,
     but a syntax character or `/`, and in a class `-` too, escaped by `\`, and a control, a line terminator or a lone
     surrogate as `\t`, `\n`, `\v`, `\f`, `\r`, `\xHH` or `\uHHHH`; flags with no spelling in the order
     `RegExp.prototype.flags` writes them, a modifiers' as ECMA-262 lists them (`ims`).
291. **Completeness**: `grammars/ecmascript-regexpp.json`, generated from @eslint-community/regexpp 4.12.3's declarations:
     its 20 node types, of 28 interfaces, each a kind or a helper (TSR-02).
292. **Tests and the corpus**: suite TSR (21, seven cases); FRM-01, FRM-02, FRM-11 and FRM-13 under their IDs; the
     corpus's `typescript_regexp`, a literal of every kind.

### Cpp RegExp (group XR)

293. **One dialect for `std::regex`'s six grammars** *(agent, open with the user)*: ECMAScript's (ECMA-262's third
     edition, 15.10.1, as [re.grammar] modifies it), POSIX's basic and extended regular expressions (XBD 9.3 to 9.5),
     and awk's, grep's and egrep's, as one `std::basic_regex` reads them, the grammar one element of the
     `syntax_option_type` it is constructed with ([re.synopt]: "at most one of the grammar elements ECMAScript, basic,
     extended, awk, grep, egrep ... If no grammar element is set, the default grammar is ECMAScript"). A `regex`, what
     `basic_regex` holds, keeps its `flags` as written (`icase`, `nosubs`, `optimize`, `collate`, `multiline` and at
     most one grammar, `SYNTAX_OPTIONS`) and its `pattern`; a term held otherwise is read as ECMAScript's.
294. **Its kinds** *(agent)*: the constructs the grammars share, each once, named as regexpp names ECMAScript's (as
     TypeScript RegExp's are, each family its own copy) and as [re.grammar] names its own productions: `regex`,
     `patternlist` (grep's and egrep's newline-separated list), `pattern`, `alternative`, `group`, `capturinggroup`,
     `quantifier`, `characterclass`, `characterclassrange`, `characterset`, `character`, `assertion`, `backreference`,
     and the class atoms `exclass` (`[:alpha:]`), `collatingelement` (`[.ch.]`) and `equivalence` (`[=a=]`); then
     invalid syntax. No helpers.
295. **What a kind's terms may be, and what each grammar has, checked by validation** *(agent)*: `HOLDS` (an
     alternative's elements atoms, a class's its class atoms, a range's ends a character or a collating element), and,
     under a `regex`, `FEATURES` (alternation not in the basic grammar but in grep's list of patterns, a group and a
     lookahead ECMAScript's alone, a repeated quantifier or anchor an ERE's, a backreference no ERE's, past `\9`
     ECMAScript's), as which standard has a kind is for C and C++ (mbse-basis [CAP-226: complete expression dialects](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-226.md#decided), "One dialect per language" and "The framework's kinds
     with subterms stay shared").
296. **Its properties** *(agent; as harmonized, item 302)*: a quantifier's `raw` (its spelling, printed where it has one),
     `min`, `max`, `greedy` and `element`; a character's `raw` and `value`; a character set's `setKind` and `negate`; an
     assertion's `assertionKind`, `negate` and `alternatives` (a lookahead's); a backreference's `ref`, a number, as no
     grammar names a group; a class atom's `name`.
297. **Editions** *(agent)*: C++'s three, C++17, C++20 and C++23, every kind in each: [re.grammar] is the same in the
     three. Superseded by item 462: from C++11, C++'s five.
298. **Its printer is its own** *(agent)*: its terms hold no other dialect's, and no subterm of another dialect is
     one, so it shares nothing with the C family's printer but its reading of invalid syntax; the grammar, which a term
     alone does not say, is the context it writes in (a BRE's `\(...\)` and `\{m,n\}`, awk's escapes, ECMAScript's).
299. **Nothing bound** *(agent)*: a capturing group is numbered, not named, in every grammar (ECMA-262's third edition
     has no named group), and a backreference resolves it by its number.
300. **Completeness** *(agent)*: `grammars/cpp-regex.json`, written from [re.grammar], ECMA-262's third edition and
     POSIX XBD 9.5, production by production, each mapped to its kinds, or listed as not a kind with its reason (XRX-10).
301. **Tests and the corpus**: suite XRX (25, ten cases); FRM-01, FRM-02 and FRM-13 under their IDs; the corpus's
     `cpp_regexp`, a regex of every kind but `patternlist`, which ECMAScript, the one grammar of the others, has not,
     and which FRM-02's sample holds *(agent)*.

### The merge, and the coordinator's decisions

302. **The three dialects name ECMAScript's constructs alike** (the coordinator's decision): where a construct is
     ECMAScript's too, Python RegExp and Cpp RegExp name its properties as TypeScript RegExp does, after regexpp: a
     character set's `setKind` and an assertion's `assertionKind` (each was `kind`), a spelling as written `raw` (a
     character's, first as regexpp orders it, and Cpp RegExp's quantifier's, each was `text`), and Python RegExp's
     backreference's and conditional's group `ref`, a number or a name (were `number` and `name`, exactly one)
     *(agent: a conditional, Python's own, takes the backreference's name for the group it tests)*. Their messages
     follow ("CharacterSet.setKind cannot be ...", "a backreference needs a ref", "a backreference's ref must be
     positive, got 0"), with their printers, grammar files, corpus cases and suites. Python RegExp's comment keeps
     `text`, its content, not a spelling.
303. **ECMA-262's 17th Edition (ES2026), recorded as data** (the coordinator's decision, "not supporting the full
     standard is prohibited"): its pattern grammar (22.2.1) was checked against the 16th's, production by production,
     130 each, identical (tc39.es/ecma262/2025 and /2026, the 2026 edition published June 2026); none of ES2026's
     proposals changes it (TC39's finished proposals: RegExp modifiers and duplicate named groups are ES2025's,
     `RegExp.escape` a function). So `TypeScript RegExp`'s editions run to the 17th, which has the 16th's kinds, no new
     kind *(agent)*; TSR-05 and FRM-13 assert it; TypeScript5's flags are ECMAScript 2026's.
304. **Cpp and Cpp Types read Cpp RegExp** (the coordinator's decision), as each family's dialects read one another and
     Python's do, though no subterm of theirs is one; Cpp RegExp reads Cpp, Cpp Types and C Preprocessor; C
     Preprocessor does not read Cpp RegExp, its conditions and items holding no regular expression *(agent)*. FRM-01's
     `READS` asserts it.
305. **The installs** *(agent)*: wherever every new dialect is installed (FRM's `RETROFIT`, DIA's, TRN's, DOM's, the
     corpus's store), the three RegExp dialects come last, after C Preprocessor, in the merge's order: Python RegExp,
     TypeScript RegExp, Cpp RegExp; a list of some families gets theirs (TRN's Python's and C++'s; DOM's Python's and
     TypeScript's). The tutorials' toolkit's `dialects()` installs and defines all three (the coordinator's decision);
     `cold_chain()`, which holds what the case studies translate into, none.
306. **The corpus's order** *(agent)*: `python_regexp`, `typescript_regexp` and `cpp_regexp` after `c_preprocessor`, and
     their statements in that order in both languages; JSON byte-identical in both languages.
307. **Suite TSR's cells reordered** *(agent, a fix)*: each case's code stood before its heading, against
     mbse-basis [PRI-035: tests are notebooks: one suite each, the same case IDs in the same order in both languages](https://github.com/pitaman71/mbse-basis/blob/main/docs/PRINCIPLES.md#PRI-035) (a case is a markdown cell, then one code cell); each
     heading now precedes its code, in both languages.
308. **The skill** *(agent)*: its install list names the three, each after its family's dialect; the dialects
     reference's item 6 gains the regular expression dialects and links PYR-01, PYR-07, PYR-09, TSR-01, TSR-06, TSR-07,
     XRX-01, XRX-04, XRX-08 and XRX-10 (SKL-03: 652 links).
309. **Tests**: 230 cases in each language, with the same IDs in the same order: PYR, TSR and XRX new, 26 cases; FRM-01,
     FRM-02, FRM-11, FRM-13, PYT-01, PYP-01, TSR-05 and SKL-03 under their IDs; the install lists of DIA's, TRN's
     and DOM's setups.
310. **Open, with the user**: Cpp RegExp as one dialect for the six grammars, the grammar among a regex's flags (item
     293), against a kind per grammar or a POSIX dialect beside ECMAScript's; built so, the coordinator agreeing. Decided since (2026-11-12): "yes to a new posix family", built as items 311 to 323.

## Settled in the POSIX family, for the user's review

Built on the user's answer (2026-11-12) to item 310, "yes to a new posix family", as mbse-basis
[CAP-281: Python's, ECMAScript's and C++'s regular expressions as data](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-281.md#decided) records it: `Cpp RegExp` keeps [re.grammar]'s
grammar alone, and the grammars [re.synopt] selects by naming POSIX are POSIX's own dialects. Each choice where the
decision was silent is marked *(agent)*. A breaking change, in 0.10.0, which is unreleased, so with no alias: Cpp
RegExp's `patternlist` and its `PatternList`, its `Text.text`, and a regex's `pattern` schema.

311. **The standards' texts, checked first** (the brief's "verify"): ISO/IEC 14882 [re.synopt] (N4950, Table 118):
     `ECMAScript` "that used by ECMAScript in ECMA-262, as modified in [re.grammar]"; `basic` and `extended` "that used by
     basic (extended) regular expressions in POSIX"; `awk` "that used by the utility awk in POSIX", `grep` "by the
     utility grep in POSIX", `egrep` "by the utility grep when given the -E option in POSIX"; "at most one of the grammar
     elements". [intro.refs]: C++17 (N4659) and C++20 (N4861) cite ISO/IEC 9945:2003, C++23 (N4950) ISO/IEC/IEEE
     9945:2009, each ECMA-262's third edition (1999). POSIX (IEEE Std 1003.1, pubs.opengroup.org): XBD 9 defines two
     grammars, basic (9.3) and extended (9.4) regular expressions, in 9.5.2 (`basic_reg_exp`, with the bracket
     expression grammar both share) and 9.5.3 (`extended_reg_exp`); XCU grep defines none, reading its patterns as BREs,
     or EREs with `-E`, a `pattern_list` "separated by a <newline>"; XCU awk, Regular Expressions, uses "the extended
     regular expression notation ... except that it shall allow the use of C-language conventions for escaping special
     characters". The 2004 edition of 1003.1-2001, 1003.1-2008 and 1003.1-2017 have the same grammar, token for token;
     1003.1-2024 renames the BRE's productions (`RE_expression` to `BRE_branch` ...), adds `Back_qm`, `Back_plus` and
     `Back_bar` (`\?`, `\+`, `\|`, each the implementation's to read so), an ERE's repetition modifier (9.4.6, `*?`)
     and `REG_MINIMAL`. Nothing contradicts the decision's table.
312. **Two dialects, `Expressions.POSIX.BRE` and `Expressions.POSIX.ERE`** *(agent)*: by the rule "if the standard says
     it's a sublanguage then it's definitely at least a separate dialect", the grammars POSIX defines are XBD 9's two;
     grep's and egrep's are BREs and EREs in a list, which XCU grep defines without a grammar, and awk's are EREs spelled
     with C's escapes. So grep's list is a kind of each, `patternlist`, and awk an ERE printed with its escapes
     (`POSIX.ERE.Text.text(expression, awk)`), neither a dialect nor an edition. Named as POSIX abbreviates them (BRE,
     ERE); `Terms.SUBLANGUAGES` gains `BRE` and `ERE`, so `Terms.dialect_name` names them `POSIX BRE` and `POSIX ERE`,
     their tags `posix_bre` and `posix_ere`.
313. **One shared reading, `POSIX.Kinds`** *(agent)*: internal, as `C.Expressions.Kinds` is, giving each dialect's
     install, define, kinds, checks and printer from one definition; each dialect defines its own schemas
     (`Expressions.POSIX.BRE.Quantifier`, `Expressions.POSIX.ERE.Quantifier`), as C and C++ each define theirs.
314. **Their kinds** *(agent)*: `patternlist`, `pattern`, `alternative`, `capturinggroup`, `quantifier`,
     `characterclass`, `characterclassrange`, `characterset`, `character`, `assertion`, a BRE's `backreference`,
     `exclass`, `collatingelement` and `equivalence`, then invalid syntax; no helpers; named as Cpp RegExp's (regexpp's
     and [re.grammar]'s), each family its own copy. Their properties: Cpp RegExp's, less what POSIX lacks: a character
     set's `setKind` alone (`any`), an assertion's `assertionKind` alone (`start`, `end`), no group or lookahead, and a
     quantifier's `greedy` an ERE's alone.
315. **Checks, as XBD 9.5 has them** *(agent)*: what each kind's terms may be (`HOLDS`): a BRE's quantifier repeats no
     quantifier and no anchor (`nondupl_BRE BRE_dupl_symbol`), an ERE's any atom (`ERE_expression ERE_dupl_symbol`); a
     class's elements no character set. A BRE's anchor stands only first or last in its alternative ("a start
     assertion stands only where a BRE begins", L_ANCHOR, R_ANCHOR) and none within a subexpression ("a BRE's
     subexpression holds no anchor", 9.3.8 leaving it to the implementation); a backreference `\1` to `\9` ("a
     backreference's ref must be 1 to 9, got 10", `BACKREF`); Cpp RegExp's other messages.
316. **Editions** *(agent)*: POSIX.1's four, `IEEE Std 1003.1-2001`, `-2008`, `-2017` and `-2024`, body `org.ieee`,
     number `1003.1`, revision the year, common names `POSIX.1-2001` ... and the ISO/IEC designation C++ cites where one
     is the edition's (`ISO/IEC 9945:2003`, `ISO/IEC/IEEE 9945:2009`), frame symbols `POSIX_2001` ...; an edition that
     only incorporates technical corrigenda (2004, 2013, 2016) is not one of its own; every kind in each (`SINCE` empty);
     what 2024 added within a kind (a BRE's `\|`, `\?`, `\+`; an ERE's repetition modifier) is not recorded, as a
     feature within a kind is not for any dialect.
317. **Printing** *(agent)*: a BRE as XBD 9.3 writes it, `\(...\)`, `*` or `\{m,n\}`, its alternatives joined by
     `\|` (2024's; a BRE before has one); an ERE as 9.4 writes it, `*`, `+`, `?` or `{m,n}`, `?` after a lazy one, and a
     `?` over a quantifier as `{0,1}`, since `a+?` reads as 2024's lazy `+`; grep's list a line each; a character in its
     `raw`, else escaped where its grammar makes it special, never within brackets; with `awk`, a control character as
     awk's escapes write it. Each prints a term of the other in the other's grammar.
318. **What reads what** *(agent)*: each POSIX dialect reads the other, as each family's dialects read one another; Cpp
     RegExp reads them after its family's (`Cpp`, `Cpp Types`, `C Preprocessor`, `POSIX BRE`, `POSIX ERE`), as a C++
     term reads its holder's ABI dialect (mbse-basis [CAP-267: C and C++ terms read under the ABI their holder names](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-267.md)); POSIX's read
     nothing of C++'s. `reads` is code, not data naming what a dialect uses: not a reason to reinstate `Uses`.
319. **Cpp RegExp narrowed to [re.grammar]** *(agent)*: its kinds lose `patternlist`; a `regex`'s `pattern` holds
     `Expressions.Framework.Term`, a term of the dialect its grammar names (`GRAMMAR_DIALECTS`: ECMAScript Cpp RegExp,
     `basic` and `grep` POSIX BRE, `extended`, `awk` and `egrep` POSIX ERE), refused otherwise ("the basic grammar's
     pattern is a POSIX BRE term, got a Cpp RegExp term"); `FEATURES` keeps what C++ does not select of a POSIX term:
     grep's list under another grammar, and 2024's BRE alternation and ERE repetition modifier, which the editions C++
     cites lack ("alternation is not in the grep grammar", "a lazy quantifier is not in the extended grammar"). A
     quantifier repeats an atom alone (ECMA-262, 15.10.1, Term), checked as `HOLDS` ("a quantifier's element cannot
     hold an assertion"), replacing "a quantifier cannot repeat a word assertion" and the repeated quantifier's and
     anchor's features. Its printer writes ECMAScript alone, a regex's POSIX pattern by POSIX's printer, awk's with its
     escapes; `Text.text(expression, grammar)` goes, `ToText` stays.
320. **Completeness as data** *(agent)*: `grammars/posix-regex.json`, new, XBD 9.5's 57 productions and tokens, 2001's
     to 2017's and 2024's, XCU grep's `pattern_list` and awk's escape sequence, each mapped to `BRE.<tag>` or
     `ERE.<tag>` or listed `not`; BRE-10 and ERE-10 check every kind mapped exactly. `grammars/cpp-regex.json` keeps
     [re.grammar]'s 32, its `syntax_option_type` naming the POSIX dialects (XRX-10).
321. **Installs** *(agent)*: wherever Cpp RegExp is installed, POSIX's two follow it (FRM's `RETROFIT`, DIA's, TRN's,
     DOM's, the corpus's store and the tutorials' toolkit), each define after Cpp RegExp's; Cpp RegExp's install does
     not need them, a regex's pattern being the framework's `Term`.
322. **The corpus** *(agent)*: `posix_bre` and `posix_ere` after `cpp_regexp`, each grep's list of patterns of every
     kind of its dialect, a character with its spelling; `cpp_regexp`'s pattern now written with its dialect, as the
     framework's `Term` is; JSON byte-identical in both languages.
323. **Tests**: 250 cases in each language, with the same IDs in the same order: BRE (26) and ERE (27) new, 20 cases;
     XRX rewritten under its IDs, its titles following; FRM-01, FRM-02 and FRM-13 read the POSIX dialects (samples,
     `reads`, editions; `SUBLANGUAGES`); DIA's, TRN's and DOM's install lists; SKL-03 (668 links); CONF over the new
     cases. The skill's dialects reference links XRX-01, XRX-04, XRX-08, XRX-10, BRE-01, BRE-03, BRE-04, BRE-08, BRE-10,
     ERE-01, ERE-04 and ERE-08.

## Settled in simplification, for the user's review

Step 1 of [PRI-046: simplification, not evaluation](https://github.com/pitaman71/mbse-basis/blob/main/docs/PRINCIPLES.md#PRI-046)
([the evaluation proposal](../evaluation/README.md#as-built-the-framework-0110), As built), in 0.11.0: the framework
every family's folding rules fill, evaluation retired as a public procedure.

324. **`Framework.Simplifiers`**, the one procedure: `Simplifier(rules, literal=..., simplify=..., categories=...,
     native=..., folds=..., construct=..., guarded=...)`, called (TypeScript: `run`) with an expression and a scope, or
     a mapping of variables, gives a `Simplified`: its `residual` (a `Writer` of a term of the dialect), whether its
     root is a `literal`, whether its root is a closed constructor expression (`constructed`, item 397), then its
     `value` (else none: three-valued, a residual reads as unknown), the names it still needs (`free`), and its
     `residues`; `evaluate()` gives the value, or raises `NotEvaluated` (a `ValueError`) naming why the root is not a
     closed constructor expression (item 399). A `Residue` names a subterm left for want of a rule: its `dialect`, its
     `kind`, `what` it has no rule for, and its `category`, the evaluation inventory's class (`a` to `d`); its `reason`
     is "D what is not simplified". `NoRule(dialect, what, kind)`, a `NotImplementedError`, is what rules raise where
     they have none. `natives(dialect)` writes a native's literal as the dialect does. The name *(agent)*:
     `Simplifiers`, as `Evaluators` was, a module of procedures; `Simplified` for what it gives.
325. **Each dialect's `Simplifiers`** *(agent)*: `OfAny(expression, scope)` gives a `Simplified`; `SIMPLIFIER` is its
     simplifier, `RULES` its folding rules (C's and C++'s through `rules(dialect, folded)` and `simplifier(...)`),
     `FOLDED` the kinds its rules fold (`EVALUATED` renamed), `CATEGORIES` the inventory's classes of what its family
     has no rule for. `OfLiteral`, `OfCall`, `OfVariable`, `OfLet` and `OfQuantifier` go: one entry point per kind
     ([PRI-005: one entry point per kind](https://github.com/pitaman71/mbse-basis/blob/main/docs/PRINCIPLES.md#PRI-005)).
326. **Evaluators and Partials go**, with no alias (0.11.0 is unreleased): `Framework.Evaluators.Interpreter` is
     `Framework.Simplifiers.Interpreter`, its tables the folding rules, `evaluated` renamed `folded`, and no public
     call of its own (`evaluate(node, scope)` is the rules' protocol); `Framework.Partials` and Patterns' `Partials`
     fold into the simplifier, Kleene's short-circuits Patterns' `simplify`.
327. **The algorithm** *(agent)*: recursive substitution over immutable terms, a new term written, the old one never
     changed. At each subterm (each one `folds` allows: every one, but where SystemVerilog's sizing keeps a subterm,
     item 364), the rules compute its value in the scope; a value with a literal replaces the subterm, a literal subterm
     stays as written, a value with no literal is written as its closed constructor expression where the dialect writes
     one (`construct`, item 398: a display, such as Python3's list, dict and set or MATLAB's concatenation, or a cast of
     a literal, such as C's `(short)3`), and a value with neither (an object, a closure, unknown) keeps the subterm,
     simplified in turn, its value known to its parent's `simplify`. Where the scope does not resolve
     a reference the subterm is rebuilt from its simplified arguments, each in the scope its names are bound in: a let's
     of a known value bound to it, any other hidden (`Symbolics.UNKNOWN`), an import's among them: its root not having
     folded, its module is not entered again. A let whose body no longer refers to its name is its body. A subterm
     unchanged is kept as read, not rewritten.
328. **No refusals** *(agent)*: a kind or an operator a dialect has no rule for, invalid syntax (`error`, `missing`, of
     class `b`) and a kind of another dialect of its family stay in the residual, named; a subterm of a term the rules
     computed (a cast's type) needs no rule, and is not named. What the dialect's own semantics make an error still
     raises, as the expression would in its language (an operand of the wrong type, a wrong number of arguments, a
     division by zero, an overflow, a member a value lacks), wherever its language evaluates the subterm, unless the
     scope's option `errors` is `"stay"` (item 402); one it may never evaluate stays (item 374). A malformed term raises too (a literal with no value, a let with no body).
329. **Scopes** *(agent)*: what a scope does not resolve raises `Symbolics.Unbound`, which the simplifier catches: a
     name it does not bind, or binds to `UNKNOWN`; a function, a module or an import it does not provide. So
     `KeyError` "variable 'x' is not bound", Python's `NameError` and `ImportError`, MATLAB's "Unrecognized function or
     variable", C's "use of undeclared identifier" and SystemVerilog's "is not declared" go, and `Errors` loses
     `NameError` and `ImportError`. Excel's workbook keeps a name it does not define, a sheet or a book it does not
     have, and a function neither built in nor an add-in, in the residual, where they were `#NAME?` and `#REF!`; a
     blank cell of a sheet it has is still 0. `Symbolics.scopes(node, dialect)` gives what a term binds for each
     argument, which `free` reads too.
330. **Literals** *(agent)*: Patterns', TypeScript5's, MATLAB's and Excel's a native's; Python3's a basic scalar's,
     with a list, a tuple, a dict and a non-empty set written as their displays (item 377); C's and C++'s a value of
     `int`, `long` or `long long`, signed or not, a finite `float` or `double`, `bool` or a string, with the suffix of
     its type (`3u`, `2.5f`), and the types item 352 adds; a value of another arithmetic type is a cast of a literal
     (item 387), and a non-finite float stays; SystemVerilog's an `integer`'s value an unsized decimal integer, any
     other integral value a sized 4-state vector of its bits and signedness, a real a real, `null` the constant (where a
     subterm folds, item 364). A 2-state or `shortreal` subterm whose states could matter is a cast of a literal (item
     395). A display and a cast of a literal are closed constructor expressions, not literals (item 397). C's
     simplification gives its native (`native`).
331. **Categories** *(agent)*: each family's module holds its dialects' classes, from the evaluation inventory, keyed
     by `what`, then by kind, then `*`; invalid syntax is `b`; anything not listed `a`.
332. **Tests**: `02_Evaluators` is `02_Simplifiers` and `11_Partials` `11_Residuals`, their suites' IDs kept (EVL, PAR);
     every value assertion of a value with a closed constructor expression asserts it through `value` or `evaluate()`, a
     value with none (an Excel error, a C++ array) through the dialect's folding rules (`SIMPLIFIER.rules`) or the
     residual's text; every "is not evaluated" refusal asserts a residue ("is not simplified") or `NotEvaluated`. Titles
     naming evaluation follow; the skill's links follow them.
333. **Tutorials**: 10 and 12 teach simplification, unknown a residual and the residual the question left; 3, 4 and
     tutorial 8's pages teach a kind with no rule left in the residual, named; 9's, 10's and 14's steps renamed under
     their anchors (T09.2, T09.4, T10.5, T14.2).

### TypeScript5 (step 2)

334. **TypeScript5's folding rules** *(agent)*: `TypeScript/TypeScript5/Simplifiers` folds every kind the evaluation
     inventory gives class (a), 26, and its literal (`FOLDED`, 27 kinds): `identifier` (a `Scope`'s variables, then the
     global object's `undefined`, `NaN` and `Infinity`, `GLOBALS`), `thisexpression` (the scope's `this`, by that name),
     `constant` (`null`; a regular expression a new object of its source and flags, as its text has them), the templates
     (a tagged one's tag called with a strings array, its `raw` beside it, `undefined` where a quasi's escape is
     invalid), arrays (holes, spreads by iteration), objects (keys in ECMAScript's order, computed keys, shorthands,
     spreads, and a literal `__proto__: v`, which sets the object's prototype, item 382), member access (`?.`
     short-circuiting its chain), calls and `new` (of what the scope provides, or an arrow's closure), arrows with an
     expression body (closures binding their parameters by TypeScript Patterns' destructuring: defaults, rests, array
     and object patterns), the unary, binary, logical, conditional and sequence operators, parentheses, and TypeScript's
     five assertions, erased to their operand. The rules subclass the framework's `Interpreter` for `constant` and
     `this` only.
335. **ECMAScript's values and abstract operations, `TypeScript/TypeScript5/ECMAScript`** *(agent, as the inventory's
     partition proposed; the module takes the name of the standard it models, ECMA-262, by mbse-basis PRI-012)*: the
     value model both implementations share, and ECMA-262's operations over it, named as the standard names them
     (`type_of`/`typeOf`, `to_boolean`, `to_primitive`, `to_number`, `to_numeric`, `to_string`, `to_property_key`,
     `string_to_number`, `string_to_bigint`, `is_strictly_equal`, `is_loosely_equal`, `is_less_than`, `binary`, `unary`,
     `get`, `has_property`, `iterate`, `own_entries`, `ordinary_object_create` (TypeScript `ordinaryObjectCreate`),
     `get_prototype_of` (TypeScript `getPrototypeOf`), `ordered`, `call`, `construct`, `instance_of`, `cook`,
     `is_array_index`), with `UNDEFINED` and `HOLE` (Python), `OBJECT_PROTOTYPE` (item 383), `RegExp`, `Closure`,
     `TemplateStrings` (Python; TypeScript `templateStrings`/`isTemplateStrings`), `BUILTINS`, `MAX_BIGINT_BITS`, `kind`
     and `is_primitive`. TypeScript computes over its natives where ECMAScript's operation is JavaScript's own (number
     arithmetic, string order, bigints), Python models it (UTF-16 code units, ToInt32, Number::remainder and
     ::exponentiate, truncating bigint division); every error both raise is thrown by the module's own code, by the same
     class and message (TypeError, RangeError: Python's `ECMAScript.RangeError`, a `ValueError`).
336. **What is reachable** *(agent)*: nothing beyond the scope, since expressions may come from data. A call calls only
     a function the scope provides or a closure the expression makes; `new`, a class the scope provides (Python: a
     `type`; TypeScript: a constructor); a host function is called without `this`. ECMAScript's built-in methods are
     read, not modeled: a property a value inherits from a built-in prototype raises `NoRule` by its name, "TypeScript5
     String.prototype.toUpperCase is not simplified" (`ECMAScript.BUILTINS`, ECMAScript 2025's prototypes' properties,
     Annex B's among them, 139), class `c`; any other inherited name is `undefined`, and `in` finds both. A host value
     (neither a primitive, an array, a plain object, a regular expression, a function nor a data object) is read by
     nothing: "TypeScript5 host value is not simplified", class `c`. A data object (mbse-schemas') reads as an object of
     its set properties, a list an array, an int a bigint.
337. **Literals written back** *(agent)*: a boolean's, a string's, a non-negative number's and bigint's literal; a
     negative one as `-` of its magnitude (a negative literal is no TypeScript source, and `(-3) ** x` needs the
     unary); NaN, Infinity and `undefined` by their global names, -0 as `-0`; `null` and a regular expression a
     `constant`. An array of such values is its display, a hole an elision; an object its display, a key an identifier
     where it is `[A-Za-z_$][A-Za-z0-9_$]*`, an array index a number, else a string, an own property named `__proto__` a
     computed key, and a prototype other than %Object.prototype% a `__proto__` key (item 385). A
     closure, a data object, a host value and a tagged template's strings have none.
338. **Short circuits** *(agent)*: `true && x`, `false || x` and `null ?? x` are `x`; `c ? a : b` its chosen branch
     when `c` is known; a sequence whose leading terms are known its last; parentheses kept as written.
339. **BigInt's size** *(agent)*: an exponent or a left shift beyond `MAX_BIGINT_BITS` (2 ** 30, V8's limit) raises
     RangeError "Maximum BigInt size exceeded" before it is computed; any other result is computed (Python's ints are
     unbounded, V8 throws beyond its limit with the same message).
340. **Tests**: suite TSS, `29_TypeScript5` *(agent: the inventory's partition numbered TypeScript5's suite 27, after
     Python3's; with POSIX's at 26 and 27, the order shifts by two)*, TSS-01 to TSS-09, the same in both languages;
     DIA-21's simplification assertions follow (its title: "simplification by ECMAScript's semantics (TSS)"); tutorials
     8.0, 8.04, 8.05 and 8.06 show the folds (`x as Reading` with `x = 5` folds to 5; a regular expression constant is a
     literal, its value an object; a pattern's name resolves in a scope).

### Python3 (step 2)

341. **Python3's folding rules** *(agent)*: `Python/Python3/Simplifiers` folds every kind the evaluation inventory gives
     class (a), 14, beside the 16 it folded before (`FOLDED`, 30 kinds): `constant` (`None`, `...`, a complex number),
     `parenthesized`, `concatenatedstring`, `joinedstr`, `templatestr`, `tuple`, `set`, `starred`, `slice`, `listcomp`,
     `setcomp`, `dictcomp`, `namedexpr` and `lambda`; and the inventory's 5 class (a) refusals within the kinds it
     folded: keywords and `**` in a call, a dict's `**` item, a comprehension's target that unpacks (a tuple, a list,
     one `*starred`, parentheses), `is` and `is not`, and `@`. Python 3.15's `*` element of a comprehension and `**` of
     a dict comprehension fold too. The rules subclass the framework's `Interpreter` for `constant` only. A `None`,
     `...` or complex value folds to a `constant` (`P.constant(value)`); a tuple to its display, as a list's and a
     dict's are, and a non-empty set to its display (item 377); an empty set, a slice, a closure, a template and a
     generator have no closed constructor expression: their subterms are simplified, and nothing is named (item 378).
342. **Closures** *(agent)*: a `lambda`'s value is a closure over the scope it is made in, its defaults evaluated then,
     callable by `call` in any scope (the scope allows what the expression made), binding Python's parameters
     (positional-only, defaults, `*args`, keyword-only, `**kwargs`) with CPython's messages ("<lambda>() missing 1
     required positional argument: 'a'", "<lambda>() takes from 1 to 2 positional arguments but 3 were given"). In
     TypeScript it is a function that also takes keywords. A residual lambda's body is simplified in the scope it is
     made in, its parameters hidden (`lambda x: x + 2` where `y` is 2).
343. **Keywords** *(agent)*: a builtin of the scope takes the keywords Python's takes (`max` and `min`: `key`,
     `default`; `sum`: `start`), any other "abs() takes no keyword arguments"; a function of the scope's variables or
     modules takes them in Python, and none in TypeScript ("f() takes no keyword arguments"), a JavaScript function
     having no keyword parameters (EQUIVALENCE).
344. **Identity** *(agent)*: `is` is True for the same singleton (`None`, `...`, `True`, `False`) or the same other
     value (a list, an object, a closure), False across types or for unequal values; whether two equal immutable values
     (`1 is 1`, `'a' is 'a'`, `(1,) is (1,)`, two NaNs) are one object Python leaves to the implementation, so it stays,
     "Python3 compare 'is' of equal immutable values is not simplified", of class `b`, no value of the language's own.
     The scope's option `identity` chooses otherwise (item 405).
345. **f-strings and t-strings** *(agent)*: a field converted (`!r`, `!s`, `!a`) and formatted by `format()`'s
     mini-language for a str, an int, a bool, a float and a complex number, correctly rounded in TypeScript as CPython
     rounds. A complex number's format is composed as CPython 3.14's `format_complex_internal` composes it: each part a
     float's, the imaginary part signed `+` unless the real part is left out, then `j`; with no type, repr's digits
     (`g`'s with a precision), in parentheses unless the real part is +0, which is left out; padded as a whole
     (cross-checked, the TypeScript model against CPython, on 16,728 generated values and specs, 7,008 of them folded).
     What stays, named, of class `a`: a field of a value whose text is its implementation's (a set's order, an object's,
     a generator's, a function's or a template's address: "joinedstr's field of set"); a format of such a value; a spec
     a locale decides (`n`); and a spec Python refuses (a sign for a str, zero padding for a complex number, an int's
     code for a float), which stays rather than raising Python's `ValueError` (item 404 makes it an option). The scope's options
     `locale` and `text` choose otherwise for a locale's spec and for a field whose text is its implementation's (items 404 and 407). Item 379 states how a
     `\N{...}` escape folds. A t-string's value is a template, as Python 3.14's `string.templatelib` has it (`strings`,
     `interpolations`, `values`; an interpolation's `value`, `expression`, `conversion`, `format_spec`), with no
     literal; its residual keeps its text as written, which is its value's.
346. **A residual f-string** *(agent)*: a field whose term simplified loses its text as written, so that it prints its
     new term; a debug field's (`{x=}`) label becomes text before it, its conversion `!r` unless it has one or a spec
     (`f'x + (1+2)={x + 3!r}'`), through the simplifier's `simplify` hook. The framework rebuilds a helper with its
     attributes as read, so a dialect whose helper spells its terms must respell it itself (open below).
347. **Complex numbers** *(agent)*: CPython 3.14's arithmetic, in TypeScript too: a real operand not made complex
     (`(1-0j) + 1.0` is `(2-0j)`), division by Smith's algorithm, products and quotients recovering infinities as C11's
     Annex G does, and a power by repeated multiplication where its exponent is an integer of at most 100; any other
     complex power, and a real power whose value is complex (`(-8) ** 0.5`), needs the platform's `pow`, `atan2`, `cos`
     and `sin`, so it stays, "Python3 binop '**' of a complex power is not simplified", of class `a`, unless the scope's
     option `math` is `"host"` (item 406). `abs` of a complex
     number is the correctly rounded `hypot` in both languages, which CPython's libm need not give: a deliberate
     difference from CPython in its last bit, where libm's `hypot` is not correctly rounded.
348. **Targets** *(agent)*: a comprehension's targets are checked when it folds: a target that writes into data
     (`for o.a in ...`, `for (p, o[0]) in ...`) and an `async for` stay, of class `d`; two starred targets in one
     sequence, or one alone, of class `b`, as invalid syntax.
349. **TypeScript's values** *(agent)*: a tuple is mbse-schemas' `Repr.Tuple`, a set a `Set` of Python-distinct items
     in insertion order, a dict a `Map` (or an object of variables), a complex number a `Domains.ComplexValue`, a slice
     and a template private classes whose type names are Python's; `@` raises Python's `TypeError` for every value, none
     having `__matmul__`.
350. **Tests**: suite PYS, `28_Python3` (the number the coordinator assigned, before TypeScript5's 29), PYS-01 to
     PYS-12, the same in both languages, from the earlier draft's DIA-31, split by construct; `06_Dialects` is DIA-01 to
     DIA-30 again, DIA-02's tables keeping three rows the step added (a `*` argument, a chain with `is`, `None`) and
     asserting `@`'s TypeError and the builtins' keywords where they named residues; PYT-08 asserts a lambda's value has
     no literal. Tutorial 3's T03.7 shows the constants fold (`2j`, `None` and `...` literal roots), re-run with its
     outputs in both languages; no other tutorial's outputs change.

### C and C++ (step 2)

351. **C's and C++'s folding rules** *(agent)*: `C/Expressions/Simplifiers` folds every kind the evaluation inventory
     gives C class (a), 8, and its 4 refusals within evaluated kinds, by ISO/IEC 9899: `constant` (`nullptr`),
     `parenthesizedexpression`, `extensionexpression`, `concatenatedstring`, `genericselection`, `sizeofexpression`,
     `alignofexpression`, `compoundliteralexpression`, the comma, a literal of `_BitInt(N)`, a cast to `void` and GNU's
     `a ?: b` (`FOLDED`, 17 kinds with the literal, `variable` and those C folded before). `Cpp/Expressions/Simplifiers`
     folds C++'s 14 and its 2 within, by ISO/IEC 14882: `thisexpression`, `userdefinedliteral`,
     `functionalcastexpression`, `namedcastexpression`'s `static_cast`, `sizeofpackexpression`, `foldexpression`,
     `packexpansion`, `throwexpression`, `<=>` and an `idexpression` of a qualified name, with C's that C++ has
     (`FOLDED`, 23 kinds). The two dialects share C's rules where C++ has C's kinds: `rules(dialect, folded, extend)`
     builds them, `extend(operations, rules)` adding a dialect's own (C++'s), and `simplifier(dialect, folded,
     categories, write, extend)`; `RULES` is each dialect's (`SIMPLIFIER.rules`). The rules are `Rules`, the framework's
     `Interpreter` with `nullptr`'s value, `declared(type, node, scope)` (the type a type name names), `type_of(term,
     scope)` (an unevaluated operand's type, TypeScript `typeOf`) and `typings` (C++'s casts'); values while folding
     are `Typed` (a C type and a native), `VOID` (a cast to `void`'s value), `ArrayType`, `Pack`; `Untyped` is what
     typing raises where a declaration gives the type.
352. **Literals written back** *(agent)*: a value folds into the literal of its type where its type, by its identity
     (`Domains.Types.identity`, 355), has a suffix (`Domains.literal_suffix(name, language)`, TypeScript
     `literalSuffix`): `int`, `long`, `long long`, signed or not, `bool`, `float`, `double`, `long double` (`L`), C's
     `_FloatN`, `_FloatNx` and decimal types (`f16`, `f32x`, `df`), C++'s `std::floatN_t` and `std::bfloat16_t`
     (`f16`, `bf16`), where the binary64 value of its literal rounds back to it exactly (`3.0L`, `0.3dd`; a long double
     third stays); a bit-precise integer where its narrowest literal is of its type (`7wb`, not a `_BitInt(4)` 1); a
     string; `nullptr` its `constant`. A typedef's value is the standard integer type it is (`(int64_t)5 + 1` is `6l`).
     A value of a type with no suffix (`char`, `short`, `wchar_t` in C++, which is a type of its own there, a
     `uint8_t`) is written as a cast of a literal (item 387), and its promoted arithmetic folds (`(char)200 + 0` is
     `-56`). A `_BitInt` whose narrowest literal is of a narrower type is written as a cast of a literal too.
353. **Unevaluated operands** *(agent)*: `sizeof`'s, `alignof`'s, `_Generic`'s controlling operand and the
     conditional's other operand are typed, not evaluated (`sizeof(1 / 0)` is `4ul`), by their kinds: a literal's,
     a cast's, the promotions and the usual arithmetic conversions, a comparison's (C's `int`, C++'s `bool`: C's
     folding still gives `bool`, see tech debt), `sizeof`'s `size_t`, a string literal's array of its encoding's code
     units and its zero. A variable's type is its value's, as folding types it. A member's, a call's, a subscript's,
     or an operand an `*` or `&` holds is its declaration's: it stays, class `c` (mbse-basis [CAP-232: domains inferred
     for terms](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-232.md)).
354. **Layout** *(agent)*: a scalar type's size and alignment, `Domains.layout(type)`, are its width rounded up to a
     power of two bytes, as both stored ABIs (x86-64 System V and AAPCS64) lay every scalar they store out (`long
     double`'s 80 bits under AMD64 in 16 bytes, aligned to 16); an array's, its elements'. The ABI dialects store no
     size or alignment, nor a pointer's, `nullptr_t`'s or `_BitInt(N)`'s layout (the two psABIs differ there): `sizeof`
     of those stays, class `a`.
355. **Identity of types** *(agent)*: `Domains.Types.identity(type, language)` names the type a type is: a type its
     standard names is itself (`char`, neither `signed char` nor `unsigned char`; `long` apart from `long long`; a
     floating or a bit-precise integer type; C++'s `wchar_t`, `char8_t`, `char16_t`, `char32_t`); a typedef is the
     standard integer type it is, plain `char` excepted (`int64_t` is `long`, `uint8_t` `unsigned char`). `_Generic`
     matches by it; a qualified association type matches no operand; a pointer, an array or a structure, none of an
     arithmetic operand; a type a declaration names (a typedef no dialect defines, an enumeration) stays, class `d`.
356. **The conditional** *(agent)*: `c ? a : b` converts the chosen operand to the type the usual arithmetic
     conversions give the two (ISO/IEC 9899, 6.5.15; C++ keeps one type where both are it), where the other's type is
     known without evaluating it; where only its declaration gives it, the chosen operand's type is kept, as before.
     `1 ? 2 : 3.5` is now `2.0` (DIA-12 follows); C's `1 ? true : false` is the `int` `1`, C++'s `true`. GNU's `a ?:
     b` folds the same way, `a` evaluated once.
357. **`_BitInt(N)`** *(agent, from the earlier attempt's diff)*: `Domains.CType` gains `precise` (last, so that its
     positional arguments keep their places); `Domains.bit_precise(width, signed, types)` (TypeScript `bitPrecise`) is
     C23's type, labelled `_BitInt(N)`; a `wb` literal is of the narrowest that holds it (a sign bit and N >= 2;
     `uwb` N >= 1); the integer promotions leave it; it ranks below a standard type of its width (C23, 6.3.1.1), so
     `1wb + 1` is an `int`; the usual arithmetic conversions of a signed standard type and an unsigned bit-precise one
     of its width give the standard unsigned type. A cast to `_BitInt(N)` reads its width, an integer constant;
     too small a width, or one that is not an integer, raises TypeError.
358. **C++'s names, literals and casts** *(agent)*: an `idexpression` of a qualified name of identifiers is the scope's
     variable of its spelling (`ns::x`, `::x`), like a module's member in Python3's scope; `this` the variable `this`,
     as TypeScript5's; any other name (`operator+`, `f<int>`) stays, class `d`. A user-defined literal calls the
     literal operator the scope provides by its name (`operator""_km`) with its literal's value, the standard
     library's among them (no model of `<chrono>` or `<string>`: the scope provides them, else they stay); a
     functional cast to an arithmetic type converts as a cast, `T()` and `T{}` its zero, a braced one refusing a
     narrowing conversion by the value converted (to `bool`, floating to integer, or a value not kept); `static_cast` is
     a cast; `const_cast`, `dynamic_cast`, `reinterpret_cast` and a cast to a class stay, class `d`.
359. **C++'s `<=>`, packs and `throw`** *(agent)*: `<=>` gives an `Ordering` (`std::strong_ordering` of integers,
     `std::partial_ordering` of floating values, unordered with NaN), which has no literal and compares with the
     literal 0 and with an ordering of its category; a narrowing conversion of an integer operand raises. A parameter
     pack is the scope's: `Scope(variables, functions=..., packs=...)` (TypeScript `new Scope(variables, { functions,
     packs })`); `sizeof...` its size; a pack expansion expands its pattern over the packs it names (a `Pack` a call's
     arguments splice); a fold, unary or binary, right or left, by the binary operator's rule, an empty one by `&&`,
     `||` and `,` only; a fold over an assignment, `.*` or `->*` stays, class `d`. `throw x` raises `Thrown`, carrying
     `x`'s native (message "an exception is thrown"); a rethrow stays, class `d`.
360. **Compound literals** *(agent)*: of an arithmetic type, its initializer's value converted (`(int){}` zero); of an
     array of one, an array value (its type's length or its initializer's, designators and GNU's ranges, a character
     array's string with its zero, unset elements zero), which has no literal, whose elements a subscript reads in
     their type; a structure's or a union's members are a declaration's, which the term does not hold: it stays,
     class `d`; an array of arrays, and an initializer with nested braces, are initialized as C initializes them (item
     390). An array value has no literal; in C, the simplifier writes it as a compound literal (item 389).
361. **What stays, named** *(agent)*: `CATEGORIES` gains, for C (and C++, which copies C's): `sizeofexpression`,
     `alignofexpression` and `genericselection` "of an operand of unknown type" `c`; "of a type that is not
     arithmetic" (`sizeof`, `alignof`, `_Generic`'s), "genericselection of an association of a type a declaration
     names" and "compoundliteralexpression of a type that is not arithmetic" `d`; for C++, the named casts but
     `static_cast`, "namedcastexpression to a type that is not arithmetic", "functionalcastexpression to a type that is
     not arithmetic", "throwexpression without an operand", "idexpression of a name that is not an identifier", and
     a fold over each assignment operator, `.*` and `->*`, `d`. What a layout no ABI dialect stores leaves is `a` by
     default.
362. **Tests**: suite CCS, `30_C_Cpp`, CCS-01 to CCS-14, the same in both languages (*agent*: 28 is the Python3
     family's). Existing cases follow: DIA-11 (a `wb` literal's type `_BitInt(4)`), DIA-12 (the conditional's common
     type; what now folds removed from what stays: `sizeof`, parentheses, the comma, a `_BitInt` literal, GNU's `?:`),
     DIA-24 (`FOLDED` a superset; a qualified name resolved by the scope; `operator+` stays), CTY-09 (`sizeof(int)` is
     4), XTY-09 (`static_cast<int>(1.5)` is 1, `const_cast` stays). Tutorials 8.07 (08.07.5: `sizeof(int)` folds to
     `4ul`) and 8.09 (08.09.5: `static_cast<int>(1)` folds to `1`) follow, re-run.

### SystemVerilog (step 2)

363. **SystemVerilog's folding rules** *(agent)*: `SystemVerilog/Expressions/Simplifiers` folds every kind the
     evaluation inventory gives class (a), 9, beside the 17 it folded (`FOLDED`, 26): `dollarexpression` (the last
     index of the array or queue its select indexes; within `inside`'s range, its type's least or greatest value),
     `streamingconcatenation` (11.4.14: `>>` as the items stand, `<<` slices taken from the right; a slice a constant
     or a type's width; an array's items, `with [range]`), `mintypmaxexpression` (the scope's choice),
     `emptyqueue` (an empty array, no literal), `namedconnection` and `emptyargument` (a `Subroutine`'s formals and
     defaults), `matchesexpression` and `predicateexpression` (item 366), `thisexpression` (the scope's `this`). And
     every class (a) refusal within a folded kind: a time literal (item 367), `null` (the null class handle, compared by
     identity with handles, its literal the constant), `+:` and `-:` (of a vector, or an array or queue), `+/-` and
     `+%-` (1800-2023's tolerances: `a - b` to `a + b`, `a - a*b/100` to `a + a*b/100`, in the `inside`'s type), the
     system functions of clauses 20 and 21 that compute a value (item 371), strings' methods (item 370), arrays'
     locator methods with or without `with` (`find`, `find_index`, `find_first`, `find_first_index`, `find_last`,
     `find_last_index`, `min`, `max`, `unique`, `unique_index`) and an iterator's `index()`, casts to a vector of
     constant packed dimensions, to an atom with a signing (`int unsigned'(x)`), to `realtime` (`real`, 6.12) and to
     `string` (its bytes, NUL dropped), and a package's scoped names (item 369). `RULES`, `FOLDED`, `CATEGORIES`,
     `SYSTEM`, `METHODS`, `STRING_METHODS`, `LOCATORS`, `MATH`, `CONVERSIONS`, `QUERIES`, `Scope` and `Subroutine` are
     exported. `const'(x)` is not folded: it cannot be written, `SystemVerilog Types` having no `const` keyword (a gap
     of CAP-231's model, reported).
364. **Folding inside an expression, by 11.6's sizing** *(agent)*: the dialect's `folds` hook, and its rules, fold a
     subterm wherever a literal means what the subterm meant there. Once the root has not folded, the rules size the
     whole expression in the root's scope (`_Sizing`, kept per simplification, keyed by each subterm's identity): each
     subterm's own type, and the type its position gives it, from the scope's values, and from `Scope.types`, the
     declared types of names it does not bind. A term that passes its context to its operands (parentheses,
     `min:typ:max`, the conditional, unary `+ - ~`, the binary arithmetic, bitwise and shift operators: *transparent*)
     folds into the literal of its value in its context's type, once that type is known; any other term (a name, a
     concatenation, a comparison, a call, a cast, a select, ...) folds into its own type's literal, sound wherever it
     stands. A type no literal has (a 2-state type, `shortreal`) folds into a literal where its states or format cannot
     change what stays around it: a self-determined position whose parent ignores them (a condition, a logical operand,
     a reduction, a shift count, an index, a count), or a context whose type is known and has a literal. Elsewhere it
     folds into a cast of a literal to its type (item 395). What a binding
     `matches` binds stays bound: it never folds; a type and a pattern have no value of their own and are not folded;
     in a sublanguage's term no rule reads, a term folds only where its own type's literal is sound. What stays by these
     rules names no residue. `&&` and `||` are decided by a deciding operand, `->` by a true consequent (Kleene), a
     conditional by a known condition where the branch it keeps has the conditional's own type.
365. **A cast as an assignment** *(agent)*: a cast to an integral type takes its operand as an assignment would
     (6.24.1, "the value that a variable of the casting type would hold after being assigned the expression"): the
     operand is computed in the wider of the target's width and its own, by its own signedness, then converted, so
     `16'(8'hFF + 8'h01)` is `16'h0100`; a signing cast and a cast to a real or to `string` leave their operand
     self-determined. Before, the operand was self-determined everywhere.
366. **Pattern matching** *(agent)*: a constant pattern matches a value identical to it (`===`, as slang's
     `ConstantPattern` does for a conditional's `matches`); a wildcard and a variable pattern match any value, a
     variable binding the whole value in its conditional's consequence and the conditions after it in a `&&&`, which is
     Kleene's `and` of its conditions, left to right. A tagged or a structure pattern stays, "SystemVerilog
     matchesexpression taggedpattern is not simplified", class `c` (its type, CAP-232).
367. **Parameters of simplification in the scope** *(agent)*: `Scope(variables, functions, packages=, types=,
     options=)` (TypeScript: `new Scope(variables, { functions, packages, types, options })`). A time literal is its
     magnitude in the option `timeunit` (`"1ns"`, `"100ps"`: 1, 10 or 100 of a unit), rounded to the option
     `timeprecision` (the unit by default) and scaled back, a `real`. A time literal stays where the scope gives no time
     unit, "SystemVerilog time literal without a time unit is not simplified", class `a`, because IEEE 1800 leaves the
     default to the tool. `min:typ:max` is the expression that the option `mintypmax` chooses, `typ` by default (11.11).
     Item 410 states how the scope holds its options.
368. **Calls by name and with defaults** *(agent)*: a function the scope provides may be a `Subroutine(implementation,
     formals, defaults)`; a call binds its positional arguments, then its named ones (`.b(2)`, `.b` the caller's `b`,
     `.b()` the default), an empty argument its formal's default; errors are `TypeError`s ("f's argument 'a' has no
     default", "f takes 3 arguments, its positional ones first", "f has no formal 'd', or connects it twice"). A plain
     callable has no formals: a named or an empty argument stays, "SystemVerilog callexpression with a
     namedconnection is not simplified", class `a`.
369. **A package's names** *(agent)*: `Scope.packages` maps a package's name (`$unit` the compilation unit's) to a
     `Scope` of its variables and functions, which `pkg::x` and `pkg::f(x)` read; a scoped name of a package the scope
     does not provide, or of a class, stays, "SystemVerilog scopedname is not simplified", class `d` (the two cannot be
     told apart without declarations).
370. **Strings** *(agent)*: a string is a vector of bytes, as before (6.16 over the rules' values; no `string` type is
     modeled); its text a byte per character (Latin-1), NUL dropped. `len`, `getc` (0 out of range), `toupper` and
     `tolower` (ASCII's letters, as C's), `compare` and `icompare` (-1, 0 or 1), `substr` (empty out of range), `atoi`,
     `atohex`, `atooct`, `atobin` (an optional sign, digits and underscores) and `atoreal`; the methods that write the
     string (`putc`, `itoa`, `hextoa`, `octtoa`, `bintoa`, `realtoa`) stay, class `d`, as do an array's (`push_back`,
     `sort`, ...); an enumeration's (`next`, `name`, ...) class `c`; a class handle's, class `d`.
371. **System functions** *(agent)*: the math functions (`$ln` ... `$atanh`, `$pow`, `$atan2`, `$hypot`) as C's
     library computes them, a domain error NaN and a pole an infinity, each host's library's last bit its own (item
     373), where the scope's option `math` is `host`, its default; where the option is `stay`, each one but `$sqrt`,
     `$floor` and `$ceil` stays (item 411). The simplifier also folds `$rtoi`, `$itor`, `$realtobits`, `$bitstoreal`, `$shortrealtobits`, `$bitstoshortreal` (IEEE 754's
     encodings, x and z as 0); `$countbits` (each control's least significant bit); `$isunbounded`; the array queries
     (`$left` ... `$unpacked_dimensions`, of a value: an array's or a queue's `[0:n-1]`, then its first item's, then a
     vector's `[width-1:0]`, a scalar `bit`, `logic` or `reg` none; of a type: its declared packed dimensions; a
     dimension beyond them `'x`); `$sformatf` (item 372). Any other system function stays, class `d` by default (a
     simulator's or a PLI's), `$typename` class `c`.
372. **`Formats`** *(agent)*: a new family module in both languages, exported from the package: `text` and `vector`
     (strings as byte vectors), `sformatf` (`%d %h %x %o %b %c %s %e %f %g %u %z %p %%`, case-insensitive, with `-`,
     `0`, a width and a precision; a field as wide as the value's type needs, a decimal in spaces, digits in zeros; x
     and z digits `x`, `z`, `X`, `Z`; a mismatch of specifications and arguments a `TypeError`), `real` (C's `printf` of
     a real, from its exact value by `Ieee754.decode`, rounded half to even, the same digits in both languages),
     `unformatted` and `pattern` (items 392 and 393), `unwritten` and `UNWRITTEN`: `%t %m %l %v` stay (class `d`).
373. **Tests**: suite SVS, `31_SystemVerilog`, SVS-01 to SVS-14, the same in both languages (SVS-13 also checks
     `Formats.real` against Python's own `%`, in Python only, as DIA-02 checks against Python); DIA-14's residues and
     SVP-08 follow what now folds (SVP-08's title: "Simplification leaves each of its kinds alone in the residual,
     named; a `matches` folds what it can match, binding its variable in its conditional's consequence"); FRM-01
     lists the package's `Formats`. Tutorial pages 8.13 (08.13.5: vectors of constant dimensions convert) and 8.14
     (08.14.5, retitled "Matched by a `matches`, never simplified alone": `v matches .x ? x + 1 : 0` is 2) teach the
     folds, re-run in both languages; no other tutorial's outputs change.

### The integration (coordinator)

374. **Guarded subterms** *(coordinator)*: item 328's "raises, as the expression would in its language" read exactly:
     an error raises wherever the language evaluates the subterm (`x + (1 + "a")` in Patterns, PAR-04), and a subterm
     the language may never evaluate is guarded: an error folding it, or anything within it, leaves it in the
     residual, to raise where it is evaluated, naming no residue. Before, an untaken branch raised (`c ? 1 : null.a`
     with `c` unbound). Guarded: a body its parent binds names in, but a let's (a comprehension's element, a lambda's
     with parameters), and the arguments a dialect's `guarded(node, index)` names, a new option of `Simplifier`, which
     `Framework.Simplifiers.guards(dialect, table)` builds from a table by operator, or tag where a kind has none:
     Patterns' `and`, `or` and `implies` (the second); MATLAB's `&&` and `||` (the right); Excel's `IF` (its
     branches); Python3's conditional's branches, `and`'s and `or`'s operands after the first, a comparison chain's
     after its first comparison, a lambda's body; TypeScript5's `&&`, `||` and `??`, its conditional's branches and an
     arrow's body; C's and C++'s conditional's branches, `&&`'s and `||`'s right operand, every operand of `sizeof`,
     `alignof` and `_Generic` (C's `GUARDED`, by `guarding(dialect, table)`, each argument where its entry is None),
     and C++'s lambda's and requires expression's body and `noexcept`'s and `typeid`'s operands; SystemVerilog's
     conditional's branches and the right operand of `&&`, `||` and `->`. Cases: PAR-04, DIA-04, DIA-07, PYS-12,
     TSS-09, CCS-03, CCS-05, CCS-13, SVS-02.
375. **A known `undefined`** *(coordinator)*: TypeScript's `Result` took `null` for a value passed as `undefined`, its
     parameter's default applying to it; `value` has no default now, so `void 0`, and a variable bound to `undefined`,
     simplify to `undefined` (TSS-01). Python's `Result` had no such bug, `A.UNDEFINED` being a value of its own.
376. **Suites** *(coordinator)*: each family's suite numbered after POSIX's two, in the inventory's partition's order:
     `28_Python3` (PYS, 19), `29_TypeScript5` (TSS, 10), `30_C_Cpp` (CCS, 16), `31_SystemVerilog` (SVS, 18); 313 cases
     in each language. The families' API items numbered in that order too: TypeScript5's 334 to 340 (merged first),
     Python3's 341 to 350, C's and C++'s 351 to 362, SystemVerilog's 363 to 373.

## Settled in CAP-295's step, for the user's review

This step builds mbse-basis [CAP-295: simplification of single-dialect expressions with literal
leaves](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-295.md#as-built-mbse-expressions) in
0.11.0, as its As built records. A
simplification is an evaluation when its root is a closed constructor expression (mbse-basis [VOC-034: closed
constructor expression](https://github.com/pitaman71/mbse-basis/blob/main/docs/VOCABULARY.md#VOC-034)). Each family
writes a value that has no literal as a closed constructor expression wherever its language has one, and five class (a)
shapes fold. The families' items are numbered in the inventory's partition's order, and the framework's items follow
them.

### Python3 (CAP-295)

377. **Sets written as displays** *(agent)*: Python3's `construct` option writes a non-empty set as its display
     (`{1, 2}`), a closed constructor expression, so that `Simplified.constructed` is true, `literal` is false, and
     `evaluate()` gives the set. Both implementations write the items in one order of their values, which neither takes
     from its own set: CPython's iteration order is its hash table's (and a str's hash is seeded per process), and
     TypeScript's `Set` keeps insertion order. The order ranks the kinds of item first: `None`, then `...`, then real
     numbers (bool, int and float, by value, a NaN after every other), then complex numbers (by the real part, then by
     the imaginary part, each as a real number is ordered), then strs (by code point), then bytes (by byte), then tuples
     (item by item in this same order, then by length). Items that this order ranks alike are written alike, so that
     the order of two such items never changes the text. A set display that a residual holds is written again in this
     order (`{3, 1, 1 + 1}` becomes `{1, 2, 3}`). A set's field in an f-string stays (item 345), because `str` of a set
     is CPython's iteration order, not this display.
378. **What has no closed constructor expression in Python3** *(agent)*: An empty set has none, because `{}` is a dict
     display and `set()` calls the name `set`, which is free. A frozenset has none, because `frozenset(...)` calls a
     name; a frozenset is reachable only from a scope's variables in Python, and TypeScript models no frozenset. A slice
     has none, because `slice(...)` calls a name. A template and its interpolations have identity, because CPython
     3.14's `Template` and `Interpolation` define no equality. A closure has identity, a generator has an intermediate
     state, and a module and a data object come from outside the dialect. Each of these values stays, its subterm kept,
     and the simplifier names no residue. A set that holds any of them stays too.
379. **`\N{...}`** *(agent)*: An f-string's or a t-string's `\N{name}` escape folds to the character that the name
     names, as CPython 3.14's `unicodeescape` codec looks it up, which its compiler reads a string with. The lookup
     ignores the case of ASCII's letters. It reads every name that Unicode's character database gives a character,
     every alias of `NameAliases.txt`, and the names that it derives by rule: Hangul's syllables, and the names of the
     CJK unified and compatibility ideographs, the Egyptian hieroglyphs, the Tangut ideographs, the Khitan small script
     characters and the Nüshu characters, each a prefix and the code point in at least four uppercase hexadecimal
     digits. CPython's lookup reads the Tangut ideographs' names although `unicodedata.name` gives none. The lookup
     reads no named sequence. Python refuses to compile a malformed escape (no `{`, no `}`, or an empty name) and an
     unknown name. Each stays, named "Python3 joinedstr's malformed \N character escape is not simplified" or "Python3
     joinedstr's unknown Unicode character name is not simplified", of class `b`, as invalid syntax is. The Python
     implementation reads the escape with `codecs.decode(..., "unicode_escape")`; the TypeScript implementation reads
     it with the data of item 380.
380. **The names as data** *(agent)*: `grammars/python3-unicode-names.json` holds the names that item 379 reads, about
     498 KB, generated from CPython 3.14.7's `unicodedata` (Unicode 16.0.0) and Unicode's `NameAliases.txt` 16.0.0. Its
     keys are `grammar` (what it holds), `checked`, `unicode`, `ranges` (19 ranges, each a prefix, a first and a last
     code point), `hangul` (the prefix, the first code point and the jamo's short names), `aliases` (477, each a code
     point and an alias) and `characters` (34,137 names in 14,512 runs, each run the names of consecutive code points
     that differ in their last word alone, its first name sharing its leading words with the run before). The
     TypeScript implementation imports it as a JSON module (`import ... with { type: "json" }`, which `tsconfig.json`'s
     `resolveJsonModule` allows), so that the library reads no file at run time and runs where there is no file system;
     it builds its map of names when an escape first needs them. The Python implementation does not read it at run
     time. The file lives in `grammars/` beside the other data that both suites read.
381. **Tests**: suite PYS has 14 cases, the same in both languages. PYS-13 writes sets as displays in the order of item
     377 and keeps an empty set; it also asserts that the framework's `Simplifier.known` writes a set's display. PYS-14
     folds `\N{...}` and leaves a malformed escape and an unknown name named. Python's PYS-14 also checks the data file
     against the running Python's `unicodedata` and codec: every name and alias that the file holds resolves to its code
     point, every name of each range resolves, the code points beside each range resolve to nothing, and every name that
     `unicodedata.name` gives is among the file's. TypeScript's PYS-14 checks the file's content alone (Unicode 16.0.0,
     45,786 names, 19 ranges). PYS-01 writes a set as its display, PYS-04 is titled "f-strings: conversions, debug
     fields, nested format specs and escapes; a residual's fields respelled; a field whose text is an implementation's
     stays, named", and PYS-09's set comprehension folds to `{1}`. Tutorials 3, 5, 7, 8.00 to 8.03 and 14, re-executed
     in Python, give their committed outputs.

### TypeScript5 (CAP-295)

382. **An object literal's `__proto__`** *(agent)*: a property sets the object's prototype, as ECMA-262's B.3.1 defines
     it, when its key is `__proto__`, written as an identifier or as a string, and when it is neither computed, a
     shorthand, a method nor an accessor. When its value is an object or `null`, the new object's prototype is that
     value; when its value is any other value, the property is ignored. The property is not one of the object's own
     properties, so a spread of the object does not copy it. A computed `["__proto__"]: v`, a shorthand `{ __proto__ }`
     and a method `__proto__() {}` define an own property. An object with two properties that set its prototype is an
     early error in ECMA-262, so no such object exists: the expression stays in the residual, "TypeScript5
     objectexpression duplicate __proto__ is not simplified", with class `b`, as invalid syntax does.
383. **Prototypes in `ECMAScript`** *(agent)*: `ECMAScript.ordinary_object_create(prototype, properties)` (TypeScript
     `ordinaryObjectCreate`) is ECMA-262's OrdinaryObjectCreate (10.1.12). It makes an object of the properties, in
     ECMAScript's order, whose prototype is `OBJECT_PROTOTYPE`, `null` or an object. A primitive prototype raises
     TypeError "Object prototype may only be an Object or null: 1", V8's message. `get_prototype_of(object)`
     (TypeScript `getPrototypeOf`) gives an object's [[Prototype]]: `OBJECT_PROTOTYPE`, which stands for
     %Object.prototype%, unless `ordinary_object_create` gave the object another. In Python, an object whose prototype
     is not %Object.prototype% is a private subclass of `dict` that holds its prototype. In TypeScript, such an object
     has no prototype of JavaScript's own (`Object.create(null)`), and the module records its prototype in a `WeakMap`,
     so that nothing JavaScript inherits reaches it. A scope's object with no prototype in TypeScript
     (`Object.create(null)`) therefore reads as an object whose prototype is `null`, with no built-in properties.
384. **Reads through the chain of prototypes** *(agent)*: `get` and `has_property` read an object's own property first,
     then its prototype's, and a prototype `null` ends the chain with nothing inherited. ToPrimitive finds `valueOf` and
     `toString` the same way, so that an object with a `null` prototype and no such methods raises TypeError "Cannot
     convert object to primitive value". `instanceof` asks whether a class the scope provides made the first object in
     the chain that is not an object this module made. The simplifier does not run a built-in method on an object of
     another kind: an object that inherits from an array or a regular expression and is converted to a primitive stays
     in the residual, "TypeScript5 Array.prototype.toString is not simplified" or "TypeScript5
     RegExp.prototype.toString is not simplified", and an object that inherits from an array and is iterated stays,
     "TypeScript5 Array.prototype.values is not simplified", each with class `c`, as every built-in method has. A host
     value in the chain stays, "TypeScript5 host value is not simplified", with class `c`.
385. **Written back as a closed constructor expression** *(agent)*: the simplifier's `construct` writes an object whose
     prototype is not %Object.prototype% as its display with a `__proto__` key first, an identifier that is neither
     computed nor a shorthand, whose value is the prototype's literal (`null`, a regular expression) or display:
     `({ __proto__: null, a: 1 })`, `({ __proto__: { a: 1 }, b: 2 })`. Such a residual is `constructed`, and
     `evaluate()` gives the object. An object whose prototype has neither a literal nor a display, such as a closure or
     a host value, stays, its subterms simplified.
386. **Tests, and the values that stay** *(agent)*: suite TSS has 10 cases, TSS-10 among them, the same in both
     languages. No other value of the TypeScript5 simplifier
     has a closed constructor expression that the simplifier does not write. A boolean, a number, a bigint, a string,
     `undefined`, `null` and a regular expression have literals; an array and an object of such values have displays. A
     closure stays, because the value that an arrow makes depends on the scope in which it was made, which the closure
     does not keep as a term. A tagged template's strings array stays, because only a call of a tag function makes it.
     A data object and a host value stay, because they come from outside the dialect. A value made by a constructor
     that the scope provides, such as `new Map(...)`, stays, because its constructor is a free name.

### C and C++ (CAP-295)

387. **A value no literal spells, as a cast of a literal** *(agent)*: the C family's simplifier passes `construct` to
     the framework's `Simplifier`. A value of an arithmetic type that has no literal (`char`, `signed char`, `unsigned
     char`, `short`, `unsigned short`, C++'s `wchar_t`, `char8_t`, `char16_t` and `char32_t`, and a `_BitInt(N)` whose
     narrowest literal is of a narrower type) is written as `(T)literal`, a closed constructor expression. `T` is the
     type's identity (`Domains.Types.identity`), so a typedef's value is written as the standard type it is:
     `(uint8_t)300` folds to `(unsigned char)44`. `T` is written with its keywords where each word is one of
     `C.Domains.KEYWORDS` (TypeScript `KEYWORDS`), which is public, and as a named type otherwise (C++'s `wchar_t`); a
     bit-precise integer type is written `_BitInt(N)` or `unsigned _BitInt(N)`. The literal is the value's own where it
     has one, else the literal of the first of `int`, `long` and `unsigned long` that holds the value, else the value's
     narrowest `wb` literal (`(_BitInt(70))36893488147419103232wb`). The cast is written from the value, so a cast that
     is already of a literal is rewritten to its value's (`(char)200` folds to `(char)-56` under AMD64 and stays
     `(char)200` under AAPCS64). The residual's root is then `constructed`, not `literal`, and `evaluate()` gives the
     value's native. A floating value that no binary64 literal spells, and a non-finite one, stay, because no cast of a
     literal converts to them exactly; `void`, an object and a C++ ordering stay too. The scope's option `casts` leaves a
     value of a type with no literal in the residual instead, where the caller chooses `"stay"` (item 408).
388. **The Cpp dialect's simplifier writes C's cast** *(agent)*: when the Cpp dialect's simplifier writes a value that
     has no literal, it writes the C-style cast `(T)x`, as the C dialect's simplifier does, and not the functional cast
     `T(x)`. In C++, a functional cast's type is one simple type specifier, so `unsigned char(5)` is ill-formed C++,
     while `(unsigned char)5` is valid in both languages. The two dialects' simplifiers therefore write the same form.
389. **A C array as a compound literal** *(agent)*: in C, an array whose elements a compound literal gave is written as
     a compound literal of its elements: `(int[]){10, 3}`, and an array of arrays `(int[][2]){{1, 2}, {3, 0}}`. The
     outer length is left to the items, every element is written (zeros too), and each inner length is written. Each
     element is written as its literal, or as the literal that converts to it (item 387), so a character array's
     elements are integers, not a string (`(char[]){104, 105, 0}`). An array whose elements no literal converts to stays
     (`(long double[]){1.0L / 3}`). A list that a variable holds stays, because its elements carry no C type. A C++
     array stays, because C++ has no compound literal and its casts name an array type only through a typedef, which a
     declaration gives.
390. **Initialization by ISO/IEC 9899, 6.7.10** *(agent)*: a compound literal of an arithmetic type, of an array of
     one, or of an array of arrays of one is initialized as C initializes an object. Each item initializes the next
     scalar, its braces elided; an item in braces initializes the next element of the array it is within, or the scalar
     it reaches (`{1}`, and `{}` its zero); a designation of one or more designators (`[1][0] = 5`) names what its item
     initializes, and the next item initializes what follows it; GNU's range (`[0 ... 1] = {1, 2}`) repeats one item; a
     string initializes the first character array that it reaches; a later item overrides an earlier one, and braces
     initialize all of their object anew. What C leaves undefined or makes a constraint violation raises `TypeError`:
     "too many braces around a scalar initializer", "designator in initializer for scalar type 'int'", "an array of
     unknown size is initialized by an empty initializer" (C23's constraint), "array has incomplete element type", and
     "excess elements in an array initializer", which a designator beyond its array's bound raises at its own level.
     `CATEGORIES` and its descriptions name neither nested braces nor an array of arrays, and no residue names them.
391. **Tests**: suite CCS has 15 cases, the same in both languages. CCS-01, CCS-07, CCS-08 and CCS-10 assert the casts
     of literals and the compound literals, and CCS-15 asserts arrays of arrays and nested braces, initialized as C
     initializes them, each written as a compound literal, and what has no closed constructor expression. DIA-12 and
     CTY-05 assert that `(uint8_t)300` folds to `(unsigned char)44`, and `(uint8_t)(x + 1)` with `x` 255 to `(unsigned
     char)0`. Tutorial pages 8.07 (08.07.5) and 8.09 (08.09.5) teach the cast of a literal, re-run in both languages;
     tutorial 8's step T08.1, re-run in both languages, gives the value of `(uint8_t)200`, 200, on its C line.

### SystemVerilog (CAP-295)

392. **`%u` and `%z`** *(agent)*: `$sformatf` folds `%u` and `%z` by IEEE 1800-2023's 21.2.1 and 21.3.3, through
     `Formats.unformatted(value, states)`. Both write a value's bits in units of 32 bits, and the unit that holds the
     least significant bit comes first. `%u` writes each unit's 2-state bits as one word, with x and z as 0. `%z` writes
     each unit's `aval` word and then its `bval` word, as VPI's `s_vpi_vecval` holds them. Each word is written as four
     bytes, in the byte order that the scope's option `byteorder` gives (item 412). IEEE 1800 leaves the byte order to
     the host's native order. The SystemVerilog dialect's simplifier takes little-endian by default, because both ABI
     dialects that mbse-expressions stores, AMD64 and AAPCS64, are little-endian.
     `$sformatf("%u", 32'h41424344)` is `"DCBA"`. A real argument raises "%u expects an integral argument, got real".
     A width pads the field as it pads `%s`.
393. **`%p`** *(agent)*: `$sformatf` folds `%p` by 21.2.1.7, through `Formats.pattern(value)`. An integral value is
     written as `%0d` writes it, so that a value with x or z bits is written as `x`, `X`, `z` or `Z`. A real is written
     as `%g` writes it. An array or a queue is written as an assignment pattern of its items, `'{1, '{2.5, 1}, '{}}`,
     with ", " between items, which is a choice that 21.2.1.7 leaves to the implementation. A structure's value and a
     class handle, `null` among them, stay in the residual, because their members are a declaration's: "SystemVerilog
     systemcall '$sformatf' %p of an object is not simplified", class `c`. A string is a vector of bytes in the
     dialect's values, so `%p` writes it as its integral value.
394. **A string holds no NUL byte** *(agent)*: the text that `$sformatf` folds to drops every NUL byte, as a cast to
     `string` does (6.16). `%u` and `%z` write NUL bytes often, and `%c` of 0 writes one. A width counts the field's
     bytes before the NUL bytes are dropped. `Formats.sformatf`, not the simplifier, checks `$sformatf`'s arguments,
     because `%p` takes an array and every other specification refuses one: "$sformatf writes numbers and strings, not
     a list".
395. **Casts of literals** *(agent)*: SystemVerilog's simplifier passes `construct` to the framework. Wherever item 364
     keeps a subterm from folding into a literal because its type has no literal (a 2-state type, `shortreal`) and its
     states or its format could change what stays around it, the subterm folds into a cast of a literal to its type, by
     6.24.1: `int'(5)`, `int'(-3)`, `byte'(8'sb00101100)`, `longint'(64'sb...)`, `bit'(1'b1)` and `shortreal'(0.1)`. The
     cast keeps the subterm's meaning under 11.6, because a cast is self-determined and has the subterm's own type. A
     context-determined subterm folds into a cast to its context's type once the context's type is known, and it stays
     while the context's type is unknown, because a wider context could keep the carries that its own type drops. A
     keyword's type of the other signedness is written as that cast's signing, `unsigned'(int'(-1))` and
     `signed'(bit'(1'b1))`. A `shortreal` is written by the fewest significant digits that a cast rounds to the value,
     which `Formats.real` finds alike in both languages, and an infinity as a division. A subterm of a term that no rule
     reads (a sublanguage's term) folds alone into such a cast where its own type has one. The cast's operand is a
     literal of the keyword type's width and signedness with 4 states. IEEE 1800's `casting_type` admits no packed
     dimensions, so a 2-state vector as wide as no keyword's type (`bit [3:0]`) stays. The root folds into a literal:
     its context is no expression's, and item 330 writes a 2-state value at the root as a 4-state vector of its bits.
     Simplifying such a residual again gives the same residual.
396. **Tests**: suite SVS has 16 cases, the same in both languages. SVS-15 ("A value whose type no literal has
     (2-state, `shortreal`) folds into a cast of a literal to its type, where its states could matter") and SVS-16
     ("`$sformatf`'s `%u` and `%z` write a value's bits unformatted, and `%p` writes it as an assignment pattern
     (21.2.1)") are among them. SVS-15 also asserts `Simplifier.known`'s three outcomes: a value that neither a literal
     nor a cast writes, a simplifier with no `construct`, and a value that `construct` writes *(agent)*. SVS-02 asserts
     that a `bit` bound to `x` in `x + y` folds to `bit'(1'b1) + y`. Tutorial pages 8.13 to 8.17, tutorial 8 and
     tutorial 15, re-executed in Python, give their committed outputs.

### The framework (CAP-295)

397. **A closed constructor expression at the root is an evaluation** *(coordinator)*: the user decided this as
     CAP-295's acceptance criterion
     ([CAP-295](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-295.md#decided), Decided).
     `Simplified.constructed` is true when the residual's root is a closed constructor expression: a literal, or what
     the dialect's `construct` writes (item 398). `Result.constructed` says the same of a simplified subterm. Every
     literal is `constructed`. A display or a cast of literals is `constructed` and not `literal`. When the root is
     `constructed`, `value` holds its value (through `native`), and `evaluate()` gives that value.
398. **`construct`, the hook for a value with no literal** *(coordinator)*: `Simplifier(rules, ..., construct=...)`
     (TypeScript: the option `construct`) takes `construct(value)`, which writes a value that has no literal as a closed
     constructor expression of literals, or gives none where the dialect has none. Where `literal(value)` gives none,
     `known` and the reduction of each subterm call `construct`; a value with neither keeps its subterm, simplified in
     turn. `Simplifier` takes no `display` option, and no alias of one, because 0.11.0 is unreleased. MATLAB (its
     concatenation), Python3 (its displays, item 377), TypeScript5 (its array and object displays, item 385), C and C++
     (casts of literals and C's compound literals, items 387 to 389) and SystemVerilog (casts of literals, item 395)
     pass `construct`. Patterns and Excel pass none.
399. **`NotEvaluated`'s message** *(coordinator)*: `evaluate()` raises `NotEvaluated`, "the root is not a closed
     constructor expression: ", followed by why: the first residue's reason ("Python3 lambda is not simplified"), else
     the first free name ("x is not bound"), else "its value has no closed constructor expression". The suites that
     assert the message, and tutorial 8 and its pages, which print it, read this text.
400. **Tests** *(coordinator)*: EVL-06 asserts that a simplifier whose `literal` gives none and whose `construct` writes
     a literal term gives, from `known`, a `Result` that is `constructed` and not `literal`, and gives, from a
     simplification, a `Simplified` that is `constructed`, is not `literal`, and evaluates. EVL-06 covers the
     framework's `construct` branches in both languages, without depending on a dialect's `construct`.

## Settled in CAP-305's options, for the user's review

This step builds the Design of mbse-basis [CAP-305: simplification's options, chosen up
front](https://github.com/pitaman71/mbse-basis/blob/main/docs/capabilities/CAP-305.md#design) in 0.11.0. Where a
dialect's simplifier could follow either of two defensible behaviors, the caller chooses one before simplifying, as an
option of the scope. Each option's default is the behavior that the earlier items state. A scope that sets no option
therefore gives the results that those items' cases assert. The framework's items come first, and the families' items follow in
the inventory's partition's order.

### The framework (CAP-305)

401. **A scope's options** *(coordinator)*: `Symbolics.Variables(variables, options)` (TypeScript: `new
     Variables(variables, options)`) takes the options of simplification, a mapping by name (TypeScript: an object),
     which its caller chooses up front. `Variables.option(name, default)` gives an option's value, or `default` where
     the scope does not set it. A scope that `bind` makes keeps the options of the scope that it binds in.
     `Symbolics.option(scope, name, default)` reads an option from any scope, and gives `default` for a scope that has
     no options. Each dialect's scope that takes options passes them to `Variables` (items 403, 408 and 410).
402. **The option `errors`** *(coordinator)*: the framework's simplifier reads the option `errors` before it
     simplifies, so every dialect's simplifier takes it. Under `"raise"`, the default, an error that folding a subterm
     raises, where its language evaluates the subterm, raises as item 328 states. Under `"stay"`, the simplifier leaves
     that subterm in the residual, named by a residue of class `b` whose `what` names the error's class: "Patterns call
     raising TypeError is not simplified". A guarded subterm stays under either value, and it names no residue (item
     374). The simplifier refuses any other value with a `ValueError`, "the option 'errors' is 'raise' or 'stay', not
     'ignore'", before it simplifies anything. PAR-04 asserts the option, a binding that keeps it, a scope with no
     options, and the refusal, in both languages.

### Python3 (CAP-305)

403. **The scope's options** *(agent)*: the Python3 dialect's `Scope` takes the options of simplification,
     `Scope(variables, modules=..., builtins=..., options=...)` (TypeScript: `new Scope(variables, { modules,
     builtins, options })`), and passes them to `Symbolics.Variables`. `Simplifiers.OPTIONS` maps each option that
     takes a string to its two values, its default first: `specs` (`"stay"`, `"raise"`), `identity` (`"stay"`,
     `"cpython"`), `math` (`"stay"`, `"host"`) and `text` (`"stay"`, `"cpython"`). The option `locale` takes `"stay"`,
     its default, or a locale given as data (item 404). The Python3 dialect's simplifier refuses, before it simplifies,
     a value that an option does not take, with a `ValueError` such as "the option 'specs' is 'stay' or 'raise', not
     'strict'", as the framework's simplifier refuses a value of `errors` (item 402). A scope that chooses no option
     gives every default, which is the behavior that items 344, 345 and 347 state. A closure keeps the options of the
     scope that it is made in. PYS-15 asserts `OPTIONS` and a refused value, and PYS-16 to PYS-19 assert one option
     each.
404. **`specs` and `locale`: a format spec that Python refuses, and one that a locale decides** *(agent)*: by default,
     a field whose format spec Python refuses stays in the residual, named "Python3 joinedstr's format spec '+s' of str
     is not simplified", of class (a), as item 345 states. Under `specs: "raise"`, the Python3 dialect's simplifier
     raises Python's `ValueError` with CPython 3.14's message ("Sign not allowed in string format specifier"). The
     Python implementation takes the message from Python's own `format`. The TypeScript implementation models CPython's
     parser of a spec (`parse_internal_render_format_spec`) and its checks by the value's type, in the private
     functions `parse` and `refusal`: an invalid specifier, both `,` and `_`, a missing precision, too many decimal
     digits, a thousands separator with a type that refuses it (the separator of a fraction's digits, new in Python
     3.14, among them), an unknown format code (written as `\x` and its code point where it is not printable ASCII),
     "precision too big", and the checks of a str, an int, a float and a complex number. A spec that Python accepts and
     the simplifier does not format, such as one that groups a fraction's digits (`.3,f`), stays under `"raise"` too.
     Both implementations read a spec as CPython reads it, so a width written in another script's digits (`٣`) folds
     in both, and a precision beyond a C `int` stays in both. The TypeScript implementation writes a point before the
     exponent of a float that `#` formats with no type (`1.e+16`), as CPython does. Under `locale`, a mapping of
     `decimal_point`, `thousands_sep` and `grouping` as Python's `locale.localeconv()` gives them (other keys are
     ignored, so that `localeconv()` itself serves), the Python3 dialect's simplifier formats a spec of type `n` as
     CPython formats one under that locale: an int as `d` writes it, a float and each part of a complex number as `g`
     writes them, the integer digits grouped as `grouping` says, and the decimal point the locale's. `grouping` lists
     each group's size from the right: 0 repeats the last size, and 127, C's `CHAR_MAX` where `char` is signed, ends
     the grouping; each size is an int from 0 to 127. Both implementations group the digits, and pad them with zeros
     where the spec asks, by CPython's `_PyUnicode_InsertThousandsGrouping` (Python `_grouped`, TypeScript `grouped`,
     which groups `,` and `_` too). The simplifier refuses any other value of `locale` with `ValueError` "the option
     'locale' is 'stay' or a mapping of 'decimal_point', 'thousands_sep' and 'grouping', not 'de'", or "the option
     'locale' maps 'decimal_point' and 'thousands_sep' to strs, and 'grouping' to a list of ints from 0 to 127". A spec
     that Python refuses stays under a locale too, a str's `n` and `,n` among them (item 345). Cross-checked: 60,000
     generated values and specs, under each option, gave the same results, residues and messages in both
     implementations, and 83,200 specs of type `n` formatted in the C locale and with `,` grouping by three gave what
     Python's own `format` gives. PYS-15 asserts 31 refusals, and PYS-18 18 locales' results; the Python suite checks
     both against Python's own `format`.
405. **`identity`: `is` between equal immutable values** *(agent)*: by default, `is` between equal immutable values
     stays (item 344). Under `identity: "cpython"`, the Python3 dialect's simplifier answers True where CPython 3.14
     keeps one object of the value however the value is made: an int from -5 to 256 (CPython's small ints), the empty
     tuple, the empty str and the empty bytes. Any other pair of equal immutable values still stays, named as by
     default, because whether CPython makes the two one object depends on how they were made: CPython's compiler merges
     the equal constants of one code object, so that `1000 is 1000` is True, while two equal ints computed apart are two
     objects. A one-character str is not among the cached values, because CPython 3.14 makes some of them apart
     (`'a'.upper() is 'A'` is False). PYS-16 asserts it.
406. **`math`: a complex power that needs the platform's functions** *(agent)*: by default, a complex power whose
     exponent is no integer of at most 100, and a real power whose value is complex, stay (item 347). Under `math:
     "host"`, the Python3 dialect's simplifier folds them by the host's math library. The Python implementation computes
     them by Python's own `**`. The TypeScript implementation computes them as CPython's `_Py_c_pow` does, by
     JavaScript's `Math.hypot`, `Math.pow` (with 1 to any power 1, as C's `pow` gives it), `Math.atan2`, `Math.exp`,
     `Math.log`, `Math.cos` and `Math.sin`, and raises `OverflowError` "complex exponentiation" where a part is
     infinite, as CPython's `_Py_ADJUST_ERANGE2` does. Each host's library may round a result's last bit apart
     (EQUIVALENCE), so the cases assert exact results only: `(-1) ** 0.5` is `(6.123233995736766e-17+1j)` in both. The
     option's name and values are the SystemVerilog family's too, whose math functions fold by the host's library by
     default (CAP-305's sixth row; item 411); each family's refusal names its own default first ("the option 'math' is
     'stay' or 'host', not 'libm'"). Both implementations fold a negative infinity to a fractional power to an
     infinity. PYS-17 asserts it.
407. **`text`: a field whose text is the implementation's** *(agent)*: by default, such a field stays (item 345). Under
     `text: "cpython"`, the Python implementation writes the field as CPython writes it: a set's `str` in its hash
     table's order, a lambda's `<function <lambda> at 0x...>` and a generator's `<generator object <genexpr> at 0x...>`
     with their addresses, a template's and an interpolation's `repr` (`Template(strings=('a', ''),
     interpolations=(Interpolation(1, 'x', None, ''),))`), and the `TypeError` that `object.__format__` raises for a
     format spec ("unsupported format string passed to set.__format__"). The TypeScript implementation writes what does
     not depend on CPython's objects: a template's and an interpolation's `repr`, and the `TypeError` of a format spec of
     a set, a lambda, a generator, a module, a template or an interpolation. In the TypeScript implementation, a field of
     a set, a lambda, a generator, a module, a data object or a host value still stays, named as by default, because its
     text is an address or the order of CPython's hash table, which no JavaScript value has; a format spec of a data
     object or a host value stays too, because the TypeScript implementation does not know its `__format__` *(agent)*.
     In both implementations, a lambda's value has CPython's type name, `function`. The Python implementation names a
     generator expression's value as CPython does, `<genexpr>`. PYS-19 asserts each implementation's results under the same ID.

### C and C++ (CAP-305)

408. **The C family's option `casts`** *(agent)*: the C family's `Scope` (`C.Simplifiers.Scope`, which the Cpp dialect
     shares) takes `options` and passes them to `Symbolics.Variables`: `Scope(variables, functions=..., packs=...,
     options=...)` (TypeScript: `new Scope(variables, { functions, packs, options })`). The C family's simplifier reads
     the option `casts` before it simplifies. Under `"write"`, the default, the simplifier writes a value of a type
     that has no literal of its own as a cast of a literal (item 387). Under `"stay"`, the simplifier leaves that
     subterm in the residual, simplified in turn: `(char)200` stays `(char)200`, `(short)(1 + 2)` becomes
     `(short)3`, and `(uint8_t)300` stays `(uint8_t)300`. The simplifier names no residue for such a subterm, as it
     names none for any other value that no closed constructor expression spells (item 378). A root that stays is not
     `constructed`, so `evaluate()` raises `NotEvaluated`, "the root is not a closed constructor expression: its value
     has no closed constructor expression". Any other value raises `ValueError`, "the option 'casts' is 'write' or
     'stay', not 'keep'", before the simplifier simplifies anything. A scope that sets no option gives the results that
     items 387 to 391 state.
409. **What the option `casts` changes** *(agent)*: the option changes only the casts that the C family's `construct`
     writes, which are the closed constructor expressions of values that have no literal of their own (`char`,
     `signed char`, `unsigned char`, `short`, `unsigned short`, C++'s `wchar_t`, `char8_t`, `char16_t` and `char32_t`,
     a typedef of one of them, and a `_BitInt(N)` whose narrowest literal is of a narrower type). A value that has a
     literal folds under either value, so `(char)200 + 0` still folds to `-56`. C's compound literal of an array
     (item 389) is written under either value, because its elements are written as literals and not as casts. The
     C family's simplifier is a subclass of the framework's `Simplifier` that reads the option and, under `"stay"`,
     hands the expression to a second `Simplifier` of the same rules whose `construct` writes no cast. The framework's
     `construct(value)` hook therefore takes no scope. The option and the framework's option `errors` (item 402)
     combine: under both `"stay"`, `(char)200 + 1 / 0` stays `(char)200 + 1 / 0`, named "C binaryexpression raising
     ZeroDivisionError is not simplified", of class `b`. Test CCS-16 asserts the option in both languages.

### SystemVerilog (CAP-305)

410. **The scope's options** *(agent)*: the SystemVerilog dialect's `Scope` takes `options`, a mapping (TypeScript: an
     object), and passes it to `Symbolics.Variables`, so that `option(name, default)` reads each option and a binding
     keeps them (item 401). The scope's options are `timeunit`, `timeprecision` and `mintypmax` (item 367), `math`
     (item 411), `byteorder` (item 412), and the framework's `errors` (item 402). `Simplifiers.OPTIONS` gives the
     values of `mintypmax`, `math` and `byteorder`, each a fixed set whose first value is the default but `mintypmax`'s,
     whose default is `typ`. `timeunit` and `timeprecision` each take 1, 10 or 100 of s, ms, us, ns, ps or fs. The
     scope refuses a value that an option does not take when it is made, before anything is simplified in it, by a
     `ValueError`: "the option 'math' is 'host' or 'stay', not 'fold'", "the option 'byteorder' is 'little' or 'big',
     not 'native'", and, for `mintypmax`, `timeunit` and `timeprecision`, the messages that item 367's cases assert
     ("min:typ:max's choice is min, typ or max, got 'all'", "a time unit is 1, 10 or 100 of s, ms, us, ns, ps or fs,
     got '2ns'"). `timeunit`, `timeprecision` and `mintypmax` are options rather than keyword parameters *(agent)*, so
     that the scope holds every parameter of simplification by one mechanism, the framework's, which
     `Symbolics.option` reads from any scope. The scope takes no alias of such keyword parameters, because 0.11.0 is
     unreleased. The scope keeps a time unit's magnitude and power, read from its option, as `timeunit` and
     `timeprecision`.
411. **The option `math`** *(agent)*: under `host`, the default, the SystemVerilog dialect's simplifier folds each
     result that the host's math library decides, as item 371 states. Under `stay`, the simplifier keeps each such
     result in the residual: every math function but those that `Simplifiers.EXACT` lists (`$sqrt`, `$floor` and
     `$ceil`, whose results IEEE 754 makes exact), and a `**` whose operands make it real, which C's `pow` computes as
     `$pow` does. Each stays named, "SystemVerilog systemcall '$sin' by the host's math library is not simplified" or
     "SystemVerilog binaryexpression '**' by the host's math library is not simplified", of class `a`, which
     `CATEGORIES` gives each math function's. An integral `**` folds under either value, because its result is exact.
     An argument's error raises before the simplifier reads the option, as it would in the language. The name `math`
     *(agent)* fits the Python3 family's option of the same name (item 406), a complex power that is no integer one,
     whose default is `stay`.
412. **The option `byteorder`** *(agent)*: under `little`, the default, the SystemVerilog dialect's simplifier writes
     each 32-bit word of `%u` and `%z` least significant byte first, as item 392 states; under `big`, it writes each
     word most significant byte first. The words keep their order, the unit holding the least significant bit first,
     under either value. `Formats.unformatted(value, states, byteorder)` and `Formats.sformatf(format, arguments,
     byteorder)` take the byte order, `"little"` by default. The name `byteorder` and its values *(agent)* are those of
     Python's `sys.byteorder`. **Tests**: suite SVS has 18 cases, the same in both languages. SVS-01 and SVS-07 give
     `timeunit`, `timeprecision` and `mintypmax` as options, with the same results and messages. SVS-17 ("The scope's
     option `math`: `stay` keeps a result the host's math library decides in the residual, named; what IEEE 754 makes
     exact folds") and SVS-18 ("The scope's option `byteorder`: `big` writes `%u`'s and `%z`'s words most significant
     byte first") assert the new options, a binding keeping an option, and each refusal.

## Settled in closing the C family's gaps, for the user's review

The user's rule: "if there are any gaps in the dialect as modeled in `mbse-expressions.Dialects.<lang_ver>`, they
should be added into `mbse-expressions`. There is no reason for an expression dialect to exist that is a subset of the
corresponding node of AST in the real language." mbse-programs' C parser found three (`mbse:mbse-programs/python3/mbse/
Programs/C/Parse.py`, its departure 34): GNU's labels as values, an asm label on a declarator, and `_Pragma`.

413. **Labels as values** (GNU): `labeladdressexpression`, `&&label`, a kind of C's and C++'s
     (`Expressions.C.Expressions.LabelAddressExpression`, `Expressions.Cpp.Expressions.LabelAddressExpression`), its
     `label` its language's `Identifier`: a label's name, not a variable, as labels are names of their own (ISO/IEC
     9899, 6.2.3), which no scope binds, so validation requires none bound. An extension, in `EXTENSIONS`, and so in no
     edition. Printed at a unary operator's precedence (`&&done`, `& &&done`); its value is an address, the object
     model's, so simplification leaves it in the residual, named, class (d).
414. **Asm labels** (GNU) *(agent)*: an identifier's declarator holds `asm`, an `AsmLabel` (C Types'
     `Expressions.C.Types.AsmLabel`, among its `HELPERS`; C++'s `Expressions.Cpp.Expressions.AsmLabel`): its `keyword`
     as written (`asm`, `__asm__` or `__asm`, `ASM_KEYWORDS`; written `asm` where it has none) and its `label`, a string
     literal, or several, adjacent, a C or a C++ term. The identifier's declarator holds it, not the outermost
     declarator, as the assembler name is the declared entity's, and so an abstract declarator, a type name's, holds
     none; GCC writes it after the whole declarator (`int f(void) asm("f2")`), and the printer writes it there
     (`Printer.declarator`, the declarators within written by `nested`), before the GNU attributes that end it (item
     421). Its checks: "AsmLabel.keyword cannot be '_asm'",
     and "an AsmLabel's label is a string literal". No edition records a helper: it is GNU's, as `GnuAttributeSpecifier`
     is, which its documentation says.
415. **The pragma operator** *(agent)*: `pragmaexpression`, `_Pragma(operand)` (ISO/IEC 9899, 6.10.9, since C99;
     ISO/IEC 14882, [cpp.pragma.op], since C++11), is C Preprocessor's kind, not C's and C++'s: the standards specify
     it among the preprocessing directives, translation phase 4 runs it as the `#pragma` its operand spells, and no
     expression's parser sees it, as no parser sees `defined`. Its `operand` is an `Expressions.Framework.Term`, a
     string literal, C's or C++'s, and one ("a PragmaExpression's operand is a string literal"), as phase 4 runs before
     adjacent strings are joined. Its install adds it to C's and C++'s `Term`s, where it stands within an expression,
     and to C Types' and Cpp Types' `Term`s, among an enumeration's items, printed on a line of its own; between
     statements and declarations, mbse-programs holds it as it holds a directive there. Every edition the dialect covers
     has it (C11 to C23, C++17 to C++23). Simplification leaves it named, class (b), as the directives.
416. **Completeness**: `gnu_asm_expression` maps to `Types.AsmLabel` and `Expressions.AsmLabel`, the node tree-sitter
     writes after a declarator; inline assembly's other nodes stay listed as not expressions. tree-sitter reads neither
     `&&label` (`&(&label)`) nor `_Pragma` (a call) as a node of its own: each grammar file's `unwritten` lists those
     kinds, each with its reason, and DIA-26 accepts each of a dialect's kinds as mapped or unwritten.
417. **The corpus** is unchanged: its `c` and `cpp` cases hold neither new kind nor `AsmLabel`, and `c_preprocessor` no
     `pragmaexpression`; FRM-02's samples, DIA-24 and suite CPD hold them.
418. **Tests**: a cell of DIA-24 (the kinds, the helper, their checks, what they bind, simplification, round trips),
     DIA-25 (printing), DIA-26 (the mappings), CPD-01 to CPD-03, CPD-05, CPD-07 to CPD-09 (`_Pragma`), CTY-01, CTY-02 and
     XTY-01 (the Types' `Term`s and `HELPERS`), FRM-01, FRM-02, FRM-12 and FRM-13 (unions, samples, printing, editions),
     the same in both languages; no case is added.

## Settled in applying an ABI at the call, for the user's review

The user, for mbse-programs' C language: "Of course C and C++ need a ABI, but if we can model programs in an
abi-agnostic form and apply the ABI at the last minute, that would be advantageous" (`mbse:mbse-programs/docs/proposals/
port/README.md`, Stage 4, Decided 4). A program's terms are held by statements whose holder names no ABI.

419. **A reading** *(agent)*: `C.Domains.Reading(abi)` (TypeScript `new Reading(abi)`), `abi` an ABI dialect's
     singleton, read within the transaction open (`store.Instances.Expressions.SystemV.AMD64`,
     `store.Instances.Expressions.Arm.AAPCS64`), or None (`null`); `reading.run(read)` gives `read()`, every `Types` built
     within it (and so every validation, inference and simplification of a C or C++ term) reading under `abi`, in place
     of any ABI the holder names, and writing nothing. A reading context rather than a parameter on `validate`, `infer`
     or a simplifier: those calls keep their signatures, the framework's, which every dialect shares, and one reading
     serves each of them. A reading within another reads under its own. Python keeps the reading in a `ContextVar`,
     TypeScript in a module's variable, restored by `run` in either.
420. **Deferred checks** *(agent)*: within `Reading(None)`, a term whose holder names an ABI reads under it; where it
     names none, a type only an ABI defines (`int`, `wchar_t`, `size_t`) is deferred: `Types.find` lists it in the
     reading's `deferred`, by type, each once, in the order read ("'int' is not a type C defines, and no ABI is
     applied"), and raises `C.Domains.Deferred`, a `ValueError`. Validation leaves a deferred check out of its problems
     (a literal's range); inference and simplification, which need the type's value, raise it. Outside a reading,
     nothing changes: a holder naming no ABI gives the problem "'int' is not a type C defines, and its expression names
     no ABI", which DIA-11, DOM-19 and the tutorials assert. mbse-programs may now read its terms within
     `Reading(None)` in place of filtering that message by its text, and apply an ABI with `Reading(abi)`.
421. **An asm label before the GNU attributes that end its declarator**: GCC reads `declarator asm("name")
     __attribute__((...))`, the asm label first; the printer wrote the identifier's or the function declarator's GNU
     attributes before it. `Printer.declarator` now writes the label before the GNU attribute specifiers that end the
     declarator, those last among the attributes of the declarator written last, within its pointers, references and
     packs (an identifier's, an array's, a function's): `int *p asm("p") __attribute__((unused))`, `int f() asm("f2")
     __attribute__((cold))`. A standard attribute (`[[x]]`) stays where it is, as do GNU attributes followed by one,
     within parentheses or before a trailing return type *(agent)*.
422. **Tests**: DIA-31 (C and C++ under each ABI applied, the holder naming none: `L'\xffffffff'` and C++'s `'\xc8'` out
     of range under AMD64 and within under AAPCS64, inference and simplification, the deferred checks, a reading
     within a reading), DIA-25 (the asm label's order, a round trip), DOM-19 (`Types` within a reading), the same in
     both languages. Conformance is unchanged.

## Settled in closing C++'s gaps, for the user's review

The user's rule, as for C's: "if there are any gaps in the dialect as modeled in
`mbse-expressions.Dialects.<lang_ver>`, they should be added into `mbse-expressions`. There is no reason for an
expression dialect to exist that is a subset of the corresponding node of AST in the real language." mbse-programs' C++
parser found four (`mbse:mbse-programs/python3/mbse/Programs/Cpp/Parse.py`, its departures 38 to 41): structured
bindings, a conditional `explicit`, `__has_include`, and a user-defined literal of adjacent strings.

423. **Structured bindings** (C++17): `Expressions.Cpp.Expressions.StructuredBindingDeclarator`, the `Declarator`
     branch `structuredbindingdeclarator`, `[a, b]`: its `bindings`, C++'s `Identifier`s, the names it binds, as
     C++17's to C++23's grammar has an identifier list there (C++26's attributes on a binding and its packs, which 0.3's
     `StructuredBindingDeclarator` held as `IdDeclarator`s and `PackDeclarator`s, are outside the dialect, as C++26
     is) *(agent)*. A reference's declarator holds it (`auto &[k, v]`, as tree-sitter-cpp reads it), and
     mbse-programs' declarations, a range `for`'s and a condition's hold it; no declarator of the dialect's own
     kinds binds what it names. Its check: "a StructuredBindingDeclarator binds a name or more". Printed `[a, b]`.
424. **A conditional `explicit`** (C++20) *(agent)*: `Expressions.Cpp.Expressions.ExplicitSpecifier`, the
     `Specifier` branch `explicitspecifier`, holding its `condition`, a C++ term (`explicit(N > 1)`), or none
     (`explicit`), which `OPTIONAL`'s `*.condition` lets be empty, as a `noexceptspecifier`'s is. `explicit` alone is
     this specifier too, not a `DeclSpecifier` of keyword `explicit` as it was: [dcl.fct.spec] has one
     explicit-specifier, tree-sitter-cpp one `explicit_function_specifier` and 0.3 one `ExplicitSpecifier`, and one
     spelling should have one model; so C++'s check refuses the other ("explicit is an ExplicitSpecifier, not a
     DeclSpecifier"), which mbse-programs' converter, writing a `declspecifier` today, follows. Printed `explicit`, or
     `explicit(condition)`.
425. **`__has_include`** (C23, C++17): `hasincludeexpression`, C Preprocessor's kind, beside `definedexpression`,
     whose install adds it to C's and C++'s `Term`s, a condition's terms: `__has_include(<path>)` where `system`,
     `__has_include("path")`, or `__has_include(macro)`, its `path`, `system` and `macro` as an include directive's
     ([cpp.cond]'s header-name and its tokens a macro replaces). Its check, an include's: "a HasIncludeExpression has a
     path or a macro"; its macro's names are bound within it, as an include's are (`_header_scopes`, TypeScript's
     `headerScopes`). Its editions (`SINCE`): C23's and C++17's, so C23, C++17, C++20 and C++23. Simplification leaves
     it named, class (a) *(agent)*, as `defined` is: 1 or 0 by whether the header is found, the headers found a scope.
     The printer writes an include's and its header by one method, `Printer.header`.
426. **A user-defined literal of adjacent strings** *(agent)*: `UserDefinedLiteral` holds its `literal` or its
     `concatenation`, a `ConcatenatedString`'s value object, `"a" "b"_s`, as tree-sitter-cpp reads it and as C++ joins
     the strings before it applies the suffix ([lex.ext]); the brief's "let it hold a concatenation" is a property of
     its own, beside `literal`, so that one literal's shape, the corpus's, is unchanged. The kind requires its `suffix`
     alone; its check: "a UserDefinedLiteral has a literal or a concatenation". The strings' parts are its arguments:
     simplification calls the literal operator with them joined (`"ab" "c"_len` is 3), refusing a part that is no string
     as C's concatenation does. Printed as its parts, then its suffix.
427. **Completeness**: `structured_binding_declarator` maps to `Expressions.StructuredBindingDeclarator` and
     `explicit_function_specifier` to `Expressions.ExplicitSpecifier`, each listed before as not an expression; neither
     tree-sitter grammar parses `__has_include` (an `ERROR` node), so each file's `unwritten` lists
     `Preprocessor.hasincludeexpression`.
428. **The corpus** is unchanged: `c_preprocessor` holds no `hasincludeexpression`, nor `cpp` a structured binding, an
     `ExplicitSpecifier` or a concatenation; FRM-02's samples, DIA-24, CCS-09 and suite CPD hold them.
429. **Tests**: a cell of DIA-24 (the schemas, their checks, round trips, a concatenation's arguments), DIA-24's
     required properties, DIA-25 (printing), DIA-26 (the mappings), CCS-09 (a literal operator of adjacent strings),
     CPD-01 to CPD-05 and CPD-07 to CPD-09 (`__has_include`), FRM-01, FRM-02 and FRM-13 (unions, samples, editions), the
     same in both languages; no case is added.

## Settled in typing C++'s multicharacter literals, for the user's review

A C++ character literal of more than one c-char without a prefix, a multicharacter literal (`'ab'`), is an `int` whose
value is the implementation's ([lex.ccon]); one of one c-char is a `char`, so validation under an ABI does not report
`'ab'` ("integer literal 24930 does not fit 'char'"), as mbse-programs' cross-check needs. C types every character
constant without a prefix `int`.

430. **A character literal's c-chars**: `C.Domains.c_chars(text)` (TypeScript `cChars`) counts the c-chars a character
     literal's spelling holds between its first quote and its last, an escape sequence (simple, octal, hexadecimal,
     C++23's delimited `\x{...}` and `\o{...}`) or a universal character name (`\u`, `\U`, `\N{...}`) one, any
     other character one; 0 where it holds none or has no two quotes.
431. **C++'s typing** (`Domains.literal`): a C++ character literal without a prefix is an `int` where its `text`
     holds more than one c-char, a `char` otherwise; a literal without `text` holds one c-char *(agent)*, as no
     other attribute says how many it held. Its `text` stays a literal's spelling, which a translation does not carry,
     so a multicharacter literal translated is one of one c-char *(agent)*. A literal with a prefix keeps its prefix's
     type (`char8_t`, `char16_t`, `char32_t`, `wchar_t`), of one c-char or several; C's typing is unchanged.
432. **A multicharacter literal with a prefix** *(agent)*: validation reports it, as it reports a literal's other
     encoded properties: "a character literal with prefix 'u' cannot have more than one c-char". In C++17 and C++20,
     [lex.ccon] makes one of `u8`, `u` or `U` ill-formed and one of `L` of an implementation-defined value; C++23 (P2362)
     makes every one ill-formed. The dialect validates without an edition, and none of these has a portable value, so
     it reports all four. C's own prefixes are not C++'s to check.
433. **Tests**: a cell of DIA-24 (`'ab'` an `int`, inferred, valid and evaluated to 24930; `'a'` and `'\x61'` `char`s;
     C's both `int`s; `c_chars` of escapes and of spellings with no c-char; each prefix's multicharacter literal
     reported, of its prefix's type, and one without text not) and of DIA-31 (`'ab'` an `int` that fits under AMD64 and AAPCS64), the same in
     both languages; no case is added. Conformance is unchanged.

## Settled in grammar clauses by version, stage 1, for the user's review

Stage 1 of mbse-basis' [grammar clauses by version](https://github.com/pitaman71/mbse-basis/blob/main/proposals/GRAMMAR-CLAUSES.md):
what changes from one edition to the next within a kind is data, as the user decided: "PEP 614 removing a restriction
is still a conditional clause just with an opposite sense of version progression. That excludes having a "minimum
version" annotation which is hacky anyway"; on `Allows` and `Forbids`, "Add two optional properties on `Allows` and
`Forbids` : 'before' and 'after' which are only used by the system to guess support in the case that an edition has
no representation. And a grammar clause that has no `Allows` or `Forbids` should default to allows."

434. **The model** (the framework's install): `Expressions.Framework.GrammarClause`, a reference object, its properties
     `property` (the name of its kind's property it is about), `present` (a bool: set, or unset) and `values` (a
     container of any scalars); `Expressions.Framework.Specifies(dialect, name, clause)` owns it by name, unique
     `[dialect, name]` and `[clause]`, as `Defines` owns a domain; `Expressions.Framework.HasGrammarClause(kind,
     clause)`, one kind each, links its kind's schema, which reads its grammar clauses through `Schemas.OfObject`'s
     extension adjacency `grammar_clauses`; `Expressions.Framework.Holds(clause, kind)`, a set, the kinds of term its
     property may hold, and `Expressions.Framework.Nests(clause, nested)`, a set, the grammar clauses a held term takes
     where it is of their kind; `Expressions.Framework.Allows(standard, clause)` and `Forbids(standard, clause)`, each
     with the optional bools `before` and `after`, one entry an edition and a grammar clause. `Standard`'s adjacencies
     `allows` and `forbids`, `GrammarClause`'s `dialect` (its owner), `kind`, `kinds`, `nested`, `allowed` and
     `forbidden`; every dialect's schema has the adjacency `grammar_clauses` beside `domains`, `operations` and
     `standards`. What a grammar clause holds is one of three, by what is set: `values`, else `present`, else its
     `kinds` *(agent: three properties and a relation, where a union could not hold the kinds, which are links)*. The
     names `Specifies`, `HasGrammarClause`, `Holds` and `Nests` are *(agent)*'s.
435. **What a term takes** *(agent)*: `Framework.Standards.takes(dialect, term)`, the grammar clauses of the dialect of
     the term's kind (or a helper's: `comprehension`, `arguments`) whose property holds what they say: a value among
     `values` (of the same type: `True` is not `1`, as in TypeScript), set or unset (a container empty is unset), or a
     term of one of `kinds` that takes any nested grammar clause of its kind (item 446). A container holds what one of
     its elements does, or as its quantifier and count say (item 446); each grammar clause comes with the elements that
     took it (item 447). Nothing within the term is read but what its grammar clauses' properties hold: a caller walks the
     tree, as mbse-programs' `Check` walks it. A nested grammar clause is a grammar clause like any, owned by its
     dialect and taken where its kind's term is read alone; one no edition names is allowed by every edition.
436. **Whether an edition allows one** *(agent, building the user's decision)*: `Framework.Standards.allows(standard,
     clause)`: its own `Allows` (true) or `Forbids` (false); where it has neither, the data not representing it, the
     entries of its neighbours by revision, of its standard's number and revision branch (C's from C++'s, an ECMA-262
     edition from its 5.1 Edition's version): the nearest edition before it whose entry is flagged `after`, the nearest
     after it flagged `before`; one verdict where those give one, else allowed. A version orders by its dotted numbers
     (`3.16` after `3.15`), a year or an edition by itself; an edition with no revision is allowed.
437. **The reading's other functions**: `grammar_clauses(dialect)` by name (TypeScript `grammarClauses`, a `Map`),
     `grammar_clause_name(clause)` (`grammarClauseName`, or null), and `grammar_clause(clause)` (`grammarClause`, a
     `Map`): its `kind`'s schema, its `property`, `values` (a tuple), `present` or `kinds` (a tuple of schemas), and
     `nested` where it has any.
438. **How a define writes them** *(agent)*: each dialect's table, `GRAMMAR_CLAUSES`, of `Framework.Standards`'
     `present`, `absent`, `values` and `kinds_of` (TypeScript `kindsOf`), each its name, its kind (by tag, a helper by its
     schema's name lowercased), its property, what it holds, its nested grammar clauses' names and the editions that
     allow it by frame symbol (None, `null`, for one only nested); `grammar_clauses_spec(txn, dialect, clauses, schemas,
     editions)` (`grammarClausesSpec`, its dialect by the caller's frame symbol, item 448) gives the define's symbols (`grammar_clause_<index>`) and specs: each covered
     edition allows it or forbids it, explicitly, and each standard's oldest edition's entry is flagged `before` and its
     newest's `after` (`editions` grouped by standard: C Preprocessor's C's then C++'s, SystemVerilog Preprocessor's
     IEEE 1364's then IEEE 1800's), so an edition outside the data is guessed as its nearest is.
439. **Kinds by membership**: every `SINCE` is gone, Python3's `_SINCE` and C++'s `_SINCE_20` with them. A dialect whose
     editions do not all have every kind has `ONLY`, each such kind with the editions that have it, by frame symbol
     (Python3's `yieldfrom` in `VERSIONS[3:]`, C Preprocessor's `elifdefdirective` in `("C23", "Cpp23")`), a kind not
     listed in every edition it covers; the families' editions by frame symbol are data constants in their
     cycle-free modules *(agent)*: `Python3.Domains.VERSIONS`, `TypeScript5.Domains.VERSIONS`,
     `C.Expressions.Kinds.C_EDITIONS` and `CPP_EDITIONS`, `SystemVerilog.Expressions.Domains.SYMBOLS` (and
     `TypeScript RegExp`'s `SYMBOLS`); `SystemVerilog.Expressions.editions(every, only, covered)` replaces
     `editions(every, since, first)`, its defaulted `first` gone.
440. **The data**, each named as mbse-programs' `Check` names the language feature, from its `FEATURES` where it has
     one: Python3's 10 (`binop.op '@'` 3.5, `comprehension.is_async` 3.6, `formattedvalue.debug` and
     `arguments.posonlyargs` 3.8, `subscript with an unpacked index` 3.11, its index a `starred` or a `tuple` taking the
     nested `tuple with an unpacked element`, the list, set and generator comprehensions of unpacked elements and
     `dictcomp of unpacked mappings` 3.15); Python Types' 3 (each type parameter's `default_value`, 3.13); Python
     RegExp's 2 (a possessive quantifier 3.11, scoped flags 3.6); TypeScript5's 2 (`importexpression.options` 5.3,
     `importexpression.phase 'defer'` 5.9); TypeScript Types' 1 (`tsimporttype.options` 5.3); TypeScript RegExp's 8
     (the flags `u` and `y` ES2015, `s` ES2018, `d` ES2022, `v` ES2024; a named group, a lookbehind and a property
     escape, ES2018); C's 7 (C23's digit separators, binary integers, the suffix `wb` in each spelling, the decimal
     floating suffixes, `true` and `false`, an empty initializer, `alignof`); C Types' 31 (C23's keywords, one grammar
     clause each: `thread_local`, `constexpr`, `bool`, `_Decimal32` to `_Decimal128`, `_Float16` to `_Float128x`,
     `typeof`, `typeof_unqual`, `alignas`; `_BitInt`, `auto` and `[[ ]]` where a type name's or a parameter's specifiers
     hold them, `[[ ]]` where any of eight kinds' attributes hold it; an enumeration's underlying type); C Preprocessor's
     2 (`#warning` C23 and C++23, `#embed` C23); C++'s 19 (C++20's and C++23's from mbse-programs' `FEATURES`, a
     lambda's `static` nested, its declarator's specifiers holding a `declspecifier` whose keyword is `static`); and,
     beyond the `FEATURES` tables, recorded where a docstring named a feature within a kind *(agent)*: SystemVerilog
     Constraints' 2 (`soft` IEEE 1800-2012, a default distribution item 2023), SystemVerilog Preprocessor's 1 (an
     `` `ifdef ``'s `` `elsif `` branches, IEEE 1364-2001) and POSIX ERE's 1 (a repetition modifier, POSIX.1-2024).
     Python Patterns, TypeScript Patterns, C++ Types, C++ RegExp, POSIX BRE and SystemVerilog's other four have none.
441. **What stays code**, as no grammar clause says it *(agent)*: Python RegExp's `\N{...}`
     and `\z` (no property tells them: a character's spelling, and `\z` an assertion `stringend` as `\Z` is); POSIX
     BRE's `\|`, `\?` and `\+`, which POSIX.1-2024 leaves to the implementation; and every statement's language
     feature, mbse-programs' `STATEMENT_FEATURES`, stage 2's, PEP 614's decorator among them, a statement's. C++17's
     structured binding is every edition's, so none.
442. **Tests**: FRM-14, new, in both languages: the model's schemas and relations, Python3's grammar clauses (what each
     says, read from either side), the editions that allow each, what a term and a helper take (a value, a kind, nested,
     presence and absence), the guess for an edition the data does not represent (Python 3.16 and 2.7, a neighbour unflagged, two
     disagreeing), the default, every dialect's table against its stored data, and C's, C Types' and C++'s samples;
     FRM-13 and the dialects' suites (PYT, PYP, PYR, TST, TSP, TSR, CTY, XTY, CPD, XRX, BRE, ERE, SVP, SVA, SVC, SVD)
     assert membership (`ONLY`) where they asserted `SINCE`, and DOM-17's, DOM-19's and FRM-01's dialects their adjacency
     `grammar_clauses`.
443. **The corpus**: the dialects' singletons' documents (`c_domains`, `cpp_domains`, `python3_domains`,
     `typescript5_domains`) hold their grammar clauses, and `standards`, C23's edition, its
     `Allows` and `Forbids`; regenerated, byte-identical in both languages.
444. **The version**: 0.15.0, a breaking change (PRI-031): every `SINCE` removed, and the standards' data changed.
     0.13.0 is mbse-schemas 0.33.0's move and 0.14.0 mbse-schemas 0.34.0's (#80), which merged before the grammar
     clauses (#79), so these are the next minor.

## Settled in grammar clauses by version, stage 3, for the user's review

Stage 3 of mbse-basis' [grammar clauses by version](https://github.com/pitaman71/mbse-basis/blob/main/proposals/GRAMMAR-CLAUSES.md),
mbse-expressions' half, as the user decided, on the four: "1. I already confirmed that" (the guess for an edition the
data does not represent), "2. that's fine" (the grammar clause's further forms), "3. yes" (removals as `Forbids`), "4.
yes" (the two API fixes).

445. **An edition the data does not represent** *(agent: the API)*: `Framework.Standards.edition_allows(dialect,
     designation, revision, clause)` (`editionAllows`) and `edition_has(dialect, designation, revision, kind)`
     (`editionHas`), an edition given by its designation and its revision (`("version", "3.16")`, `["year", 2029n]`),
     separate calls beside `allows(standard, clause)` and `of(dialect, kind)`, which take a stored edition. An edition
     the dialect covers by that designation answers by its own entries; one it does not is placed among the dialect's
     editions of its standard, those whose designations differ from its own only in their revisions' text (`ISO/IEC
     9899:2029` among C's, `Python 3.16` among Python 3's) *(agent)*, and guessed from the nearest before it flagged
     `after` and the nearest after it flagged `before`: a grammar clause, where they agree, else allowed; a kind, where
     either has it, else not *(agent)*. One of no standard the dialect covers, or whose designation holds no revision,
     is allowed every grammar clause and has no kind.
     Superseded in part by item 460: a stored edition has a kind by its own entry, else by its neighbours' flagged
     entries, as one the dialect does not cover.
446. **The grammar clause's further forms** (option (a)): `GrammarClause`'s properties `quantifier` (`every` or `none`;
     unset, `any`) and `at_least` (an int; unset, 1), and `Expressions.Framework.Requires(clause, required)`, a set,
     its adjacency `requires`. A container holds it where at least `at_least` of its elements hold what it says
     (`any`), where every one does and at least `at_least` (`every`: an empty container does not), or where none does
     (`none`: an empty or unset one does) *(agent)*; a property set (`present`) is held by each of its elements
     (`at_least(2, present(...))`, two elements or more); a grammar clause is taken only where each it requires, of
     its kind, is taken on the same term; and a held term takes the nested grammar clauses of its kind where it takes
     any of them, or none is of its kind, as [PRI-020](https://github.com/pitaman71/mbse-basis/blob/main/docs/principles/PRI-020.md#decided)
     reads unions, where stage 1 required each. The writer: `every(clause)`, `none(clause)`, `at_least(count, clause)`
     (`atLeast`) and `requires(clause, names)`, each a grammar clause of `present`, `absent`, `values` or `kinds_of`
     given that form, and `GrammarClause`'s fields `quantifier`, `at_least` (`atLeast`) and `requires`.
447. **`takes` per element** *(agent: the shape)*: `takes(dialect, term)` gives a list of pairs, each a grammar clause
     taken and the indices of the elements of its property that took it, where that property is a container and the
     grammar clause says what an element holds (`values` or `kinds`, `any` or `every`), else None (`null`): the
     property as a whole (set or unset, a scalar, a count of `present`, `none`). The whole-property answer, the
     grammar clauses taken, is each pair's first. A breaking change: mbse-programs' `Check` reads `takes`.
448. **The writer's dialect**: `grammar_clauses_spec(txn, dialect, clauses, schemas, editions)`, the frame symbol of
     the dialect that owns the grammar clauses the caller's (every define here passes `"dialect"`), no longer a fixed
     `dialect`. A breaking change: mbse-programs' `Standards.define`s call it.
449. **A kind's membership flagged**: as decided, `Expressions.Framework.HasStandard(kind, standard)` has the optional
     bools `before` and `after`, as `Allows` and `Forbids` have them, one entry a kind and an edition (unique
     `[before, after]`, as theirs) *(agent: the unique clause)*: an entry of each standard's oldest edition a dialect
     covers flagged `before`, one of its newest `after`, by what is true beyond it, so that `edition_has` guesses an
     edition the data does not represent from its neighbours' entries of the kind (item 454). A kind's schema reads the
     entries, with their flags, through its extension adjacency `standards` (mbse-schemas' CAP-117).
     `editions_spec(editions, kinds)` (`editionsSpec`) gives the specs that write each edition's kinds, editions grouped
     by standard as for `grammar_clauses_spec`, and the kinds each has by its frame symbol (a dict; TypeScript a `Map`);
     every dialect with kinds writes them through it (Python3 and its family, TypeScript5 and its family, C, C Types, C
     Preprocessor C's and C++'s, C++, C++ Types, C++ RegExp, POSIX BRE and ERE, SystemVerilog's six IEEE 1364's and IEEE
     1800's). `Expressions.Framework.Standard` has no flags: `properties(standard)` gives its reference's parts.
450. **The data**: C's `literal.prefix 'u8' of a character` (C23), requiring `literal of a character` (its `quote`
     `'`, no edition naming it), and C++'s `subscriptexpression of several indices` (`at_least` 2 of its `indices`,
     C++23), both former code (item 441). Removals, each forbidden from the edition that removed it *(agent: found
     beyond the docstrings, which name none)*: Python3's `variable.name 'async' or 'await'` (Python 3.0 to 3.6, 3.7
     reserving them), C++'s `throwspecifier of types` (`throw(int)`, removed by C++17, allowed by no edition it covers),
     `throwspecifier without types` (`throw()`, C++17 alone) and `declspecifier.keyword 'register'` (removed by C++17;
     a `DeclSpecifier` is C++ Expressions' helper, which mbse-programs' declarations hold too), C++'s
     `ThrowSpecifier` among the helpers its grammar clauses are about. Python3 has 11 grammar clauses, C 9, C++ 23.
     Each `Allows` and `Forbids` entry is flagged by what is true beyond it, as the user decided: a construct the
     oldest covered edition forbids is one added later, its entry flagged `before`, unless it records a removal by that
     edition or one before it, `removed(clause)` (TypeScript `removed`, `GrammarClause`'s field `removed`), whose
     entries are not: C++14 is guessed to allow `throw(int)` and `register`, Python 2.7 a name `async`.
451. **Tests**: FRM-14 extended in both languages: the model (`quantifier`, `at_least`, `Requires`), `takes`' pairs
     (a container's indices, None for a scalar), the recorded data and the removals, an edition by designation (Python
     3.16 and 2.7, C2y, C99, one between two, another standard's, one whose designation holds no revision) for a
     grammar clause and a kind, and, in a cell of its own, each form through the writer in a frame binding Patterns'
     dialect as `language`; FRM-13 the flags on each standard's oldest and newest editions.
452. **The corpus**: `standards` (C23's `after`), `c_domains`, `cpp_domains` and `python3_domains` regenerated,
     byte-identical in both languages.
453. **The version**: 0.16.0, a breaking change (PRI-031): `takes`' result and `grammar_clauses_spec`'s signature.

## Settled in a kind's membership flagged on `HasStandard`, for the user's review

Stage 3's kinds' flags moved where the user decided them, mbse-basis' [grammar clauses by
version](https://github.com/pitaman71/mbse-basis/blob/main/proposals/GRAMMAR-CLAUSES.md), "Decided in stage 3", 1 (b):
"`HasStandard` gains `before` and `after` too", now that mbse-schemas 0.37.0 allows an extension adjacency to a
relation with properties (its CAP-117).

454. **The flags on `HasStandard`**: `HasStandard`'s properties `before` and `after` (item 449), and
     `Expressions.Framework.Standard`'s gone. Each dialect's `define` writes its editions' kinds through
     `editions_spec(editions, kinds)` (`editionsSpec`), each entry flagged by what is true beyond it: one of a
     standard's oldest edition `before`, one of its newest `after`; a kind its oldest edition lacks (added later, or
     removed at or before it) has no entry there, so none flagged `before`. `edition_has(dialect, designation,
     revision, kind)` (`editionHas`) reads them: an edition the dialect does not cover has a kind where the nearest
     before it that has it has its entry flagged `after`, or the nearest after it its entry flagged `before`; its
     answers are as before. Tests: FRM-13 asserts the flags on each standard's editions' entries, read from the
     edition's side and from the kind's (C's `constant`, C23's alone, flagged `after`), `HasStandard`'s properties and
     unique clause, and the edition's properties without flags; FRM-14's guesses for unrepresented editions stand. The
     corpus's `standards` regenerated (C23's entries flagged `after`, the edition not), its JSON byte-identical in both
     languages. A journal (mbse-schemas' `Changes`) leaves out every entry linking a schema object, so `HasStandard`'s
     entries and their flags reach no follow and no cache layer, mbse-schemas' limit, a separate question for the
     user, not worked around here. The version: 0.18.0, the standards' data changed and `editions_spec`'s signature
     (PRI-031); brought up to date with 0.17.0 (#86), mbse-schemas 0.47.0 pinned.
     Superseded in part by item 460: a stored edition is guessed too.

## Settled in the SystemVerilog Preprocessor's group, for the user's review

mbse-programs' port reported the gap
([its Stage 5](https://github.com/pitaman71/mbse-programs/blob/main/docs/proposals/port/README.md#stage-5-systemverilog),
"No open union for a conditional directive's lines"): no property of `IfdefDirective` or its `ElsifDirective` was
typed by an open union that mbse-programs extends, as `Expressions.C.Preprocessor.Group` is for C and C++, so a
conditional directive that stands among items or statements could not hold them. The user chose option (b), each
branch of a conditional a kind holding its items and its group, and then that the branches nest as C Preprocessor's
do, through `alternative`: "follow C all the way".

455. **The conditionals, C Preprocessor's shape**: `ifdefdirective` (`negated`, `name`, `condition`, `items`, `group`,
     `alternative`), `elsifdirective` (`name`, `condition`, `items`, `group`, `alternative`) and `elsedirective`
     (`items`, `group`), each a kind of the Preprocessor's `Term`, after `ifdefdirective` in its order, and of
     Constraints' `Term`, as C Preprocessor's conditionals are of C Types' and Cpp Types'. An `` `elsif `` or an
     `` `else `` is the branch after its conditional, its `alternative`, of the Preprocessor's `Term`, checked to be an
     `elsifdirective` or an `elsedirective` ("an IfdefDirective's alternative is an elsifdirective or an
     elsedirective"), as C's check reads. `branches`, `has_else`, the `else`'s container `alternative` and the helper
     `ElsifDirective` are gone (item 212); the dialect has no helpers. `items` stays a container of Constraints' terms,
     as the user decided. A condition's macros' names are bound within it (`Kind.scopes`), an `` `elsif ``'s within its
     own, as C's `elifdirective`'s.
456. **The group**: each conditional's `group`, of the open union `Expressions.SystemVerilog.Preprocessor.Group`, which
     the install creates with no branch of its own and declares a boundary (`Terms.boundaries`), as
     `Expressions.C.Preprocessor.Group`: mbse-programs extends it with the items or statements a group holds; the
     framework's readers neither walk nor validate within it. The family's printer writes it by
     `SystemVerilog.Expressions.Text.Printer.group(node)`, nothing (`""`), which a printer of the items and statements
     overrides; a conditional is written as before, each branch's group on the lines after its items, its
     `alternative` after them, and `` `endif `` once, at the end; an `elsifdirective` or an `elsedirective` alone is
     written with its `` `endif ``, as C's `#elif` alone is.
457. **`` `elsif `` dated by membership**: as C Preprocessor's `elifdefdirective` is, and as mbse-programs dates
     `ElsifDirective` (`SINCE = verilog(2001)`), `elsifdirective` is in IEEE 1364-2001 and every edition after it
     (`ONLY`), restating the grammar clause `ifdefdirective.branches`, which the shape no longer has: what it meant,
     `` `elsif `` allowed from IEEE 1364-2001, is kept, and the dialect has no grammar clauses *(agent: the
     membership over a `kinds_of` grammar clause on `alternative`, which would need one on each conditional)*.
458. **Tests and data**: SVD-01 to SVD-04 and SVD-07 to SVD-09 restated in both languages: the kinds' properties, the
     group's union, boundary and printer hook (a printer of the items and statements overriding `group`), the check of
     the branch after a conditional, the labels of a conditional's items (`argument 0`, `alternative: argument 0`),
     the editions; the several-container checks of `make` (a form without sizes, sizes that do not add up), which
     SVD-02 held, moved to SVC-05's `solve ... before`. FRM-02's and the corpus's samples and FRM-13's and FRM-14's
     tables follow. The completeness data maps slang's `ElsIfDirective` and `ElseDirective` to the kinds: 230 of
     slang's 533 syntax kinds mapped, 303 not, where stage 6 had 229 and 304. Tutorial 8.17 rerun in both languages.
459. **The version**: 0.19.0, a breaking change (PRI-031): the Preprocessor's schemas and wire format changed.

## Settled in a stored edition's membership guessed, for the user's review

`edition_has` (`editionHas`) read only a stored edition's own `HasStandard` entries (items 445 and 454), so an edition
written by hand with no kinds listed, a C2y, was told it lacked every kind. mbse-basis' [grammar clauses by
version](https://github.com/pitaman71/mbse-basis/blob/main/proposals/GRAMMAR-CLAUSES.md), "Decided in stage 3", 1 (a):
"`allows` and a kind's membership answer for an edition given by its designation and revision, stored or not, from its
neighbours' flagged entries"; and, "Reading": `allows` reads "an edition's `Allows` and `Forbids`, else its flagged
neighbours', else allowed".

460. **A kind's membership, stored or not**: `edition_has(dialect, designation, revision, kind)` reads kind by kind, as
     `allows` reads a grammar clause: the edition's own `HasStandard` entry of the kind, where the dialect covers it by
     that designation and it has one; else its neighbours' flagged entries of the kind, the nearest before it flagged
     `after` or the nearest after it flagged `before`, a stored edition placed by its own number and revision, as
     `allows` places it, one the dialect does not cover by its designation, as before *(agent)*; else not. A stored
     edition between a standard's oldest and newest, which alone carry flags, keeps exactly its own entries.
     `edition_allows` already read so, a stored edition through `allows`, and is unchanged. Tests: FRM-14, in both
     languages, writes C2y, C99 and an edition between two by hand into C, listing no kinds: C2y has the kinds C23
     flags `after`, C99 those C11 flags `before`, the one between none, and C17 exactly its own. The corpus is
     unchanged. The version: 0.19.1, a fix (PRI-031).

## Settled in a dialect's kinds added at its oldest edition, for the user's review

`editions_spec` (`editionsSpec`) flagged `before` every kind of a dialect's oldest edition (item 454), as though the
dialect's data started where its language does. Python Patterns' starts at Python 3.10, where patterns were added, so
`edition_has` guessed a Python 3.0 to 3.9 the data does not represent to have its kinds. As the user decided, mirroring
`removed(clause)`, which already keeps a grammar clause an edition removed from being flagged `before`: a dialect tells
`editions_spec` which kinds of its oldest edition were added there, and their entries get no `before`.

461. **A kind its oldest edition added**: `editions_spec(editions, kinds, added=())` (`editionsSpec(editions, kinds,
     added = [])`), `added` the schemas of the kinds each standard's oldest edition added, compared by identity, whose
     entries there are not flagged `before`, as a `removed` grammar clause's are not; by default a kind the oldest
     edition has is one the editions before it had too, as before. Python Patterns' `define` passes every one of its
     kinds, added with 3.10: its 3.10 entries carry no flag, its 3.15 entries `after`, so that `edition_has` guesses a
     Python 3.9 to lack them and a Python 3.16 to have them. Python Patterns has no grammar clauses, so nothing else
     needs the marker. The other dialects keep their flags *(agent)*: each one's oldest stored edition is its family's
     oldest of that standard (SystemVerilog's Patterns, Assertions and Constraints start at IEEE 1800-2005, the first
     edition of their standard, IEEE 1364 being another), or holds kinds added in earlier editions as well as some
     added there (C11's `_Generic` and `_Alignof`, C++17's fold expressions; C++ RegExp's `std::regex`, from C++11, at
     C++17), which a per-kind decision the user has not taken would mark. Tests: FRM-14, in both languages, a Python
     3.9 lacking and a Python 3.16 having every one of Python Patterns' kinds; PYP-06, the flags on its 3.10 and 3.15
     entries. The corpus and the completeness data are unchanged. The version: 0.19.2, a fix (PRI-031).

As the user decided, extending this before it merges: the same marker for the C family's kinds the standards plainly
date to their dialect's oldest edition, and C++ RegExp's data started where `std::regex` was added.

462. **The C family's kinds added at their oldest editions**: each dialect's kinds of its oldest edition checked against
     its standard, and only those the standard plainly dates to that edition passed as `added`:
     - C: `genericselection` (`_Generic`) and `alignofexpression` (`_Alignof`), C11's. Its other kinds are older:
       `designatedinitializer` and `compoundliteralexpression` C99's, the rest C89's; C11's `u`, `U` and `u8` prefixes
       are values of `literal`'s `prefix`, a C89 kind, and no grammar clause records them.
     - C Types: none. Its kinds, `typeid` and `enumerator`, are C89's; C11's `_Atomic(type)` and `_Alignas` are its
       helpers (`AtomicTypeSpecifier`, `AlignasSpecifier`), not kinds, which `HasStandard` does not record, and no
       grammar clause records them either; `_Static_assert`, `_Noreturn` and `_Thread_local` are no kind of an
       expression dialect (a declaration, a function specifier and a storage class: mbse-programs' grammar, or a
       `DeclSpecifier`'s keyword).
     - C++: `foldexpression`, C++17's. Its other kinds are older: `constant` (`nullptr`), `userdefinedliteral`,
       `lambdaexpression`, `sizeofpackexpression`, `alignofexpression`, `noexceptexpression` and `packexpansion`
       C++11's, the rest C++98's; C++20's four have no entry at C++17. Structured bindings are a helper
       (`StructuredBindingDeclarator`), `if constexpr` a statement (mbse-programs'), `[[...]]` attribute specifiers
       helpers, and class template argument deduction no syntax of its own (a `functionalcastexpression` or a
       declaration naming a template), so none is a kind with an entry to mark.
     - C++ RegExp: its data starts at C++11, which added `std::regex` ([re.grammar]), ISO/IEC 14882:2011 and 2014,
       C++11 and C++14, written beside C++17 to C++23 as each edition is, every kind in each, and every kind passed
       as `added`, so that C++98 and C++03 are guessed to lack them and C++26 to have them. The completeness data's
       `checked` still names the drafts its productions were written from (N4659, N4861, N4950): C++11's and C++14's
       were not read for this *(agent)*.
     Tests: FRM-13, in both languages, C11's entries flagged `before` but two, and C++ RegExp's five editions; FRM-14:
     an unrepresented C99 lacks `genericselection` and `alignofexpression`, C2y has them; C++14 lacks `foldexpression`
     and has `lambdaexpression`, C++26 has `foldexpression`; C++03 lacks C++ RegExp's kinds, C++26 has them; XRX-07:
     C++ RegExp's editions, C++11's and C++14's entries flagged no `before`, C++23's `after`. Tutorial 8.10 rerun in
     both languages (step 08.10.6 lists the five editions). The corpus is unchanged: its `standards` case is C23's.
     - C Preprocessor, as the user then decided: `hasincludeexpression` (`__has_include`), C++17's, the oldest C++
       edition it covers, so that an unrepresented C++14 is guessed to lack it and C++26 to have it. It is C23's too,
       but C's oldest edition there is C11, which lacks it, so no C entry is flagged `before` and C's side needs no
       marker. Tests: FRM-13, C++17's entries flagged `before` but one; FRM-14, C++14 and C++26 guessed.
     The version: 0.19.2, unreleased.

## What stage 2b needed (done)

- Each dialect: an `install(txn)` adding its kinds to `Expressions.Framework.Term` (a value object schema per kind,
  each with `domain`; a subterm a property of `_.Term`, variadic arguments a container of `_.Term` by an int index), its
  `Terms.Dialect` of `Terms.Kind`s (an import's `names(attributes)`, a reference's `lexical` and `ambient`, a kind's
  `check(record)` with its old messages), writers deriving `Terms.Writer` (or `E.Writer` for Basic's methods), and its
  evaluator on `Framework.Evaluators.Interpreter` (implementations take `(thunks, term, scope)`; a term's attributes
  through `Terms.attributes_of(Terms.kind_of(term)[1])`). A dialect whose kinds' tags are Basic's (`let`, `call`)
  reads them from the same branches; a kind of its own that clashes with a framework branch's tag needs another tag.
- `Framework/Translators.py` (`Terms.Form`, `Dialect.make`, which now gives a writer, and `Terms.same`) and the twelve
  translators: a translation is a writer, written in a transaction by its caller.
- `ToText` reading terms through `Terms.form`. (`Python.Text.FromFunction`, which gave a Basic writer in EXP-12, is
  removed, as the user decided (2026-10-30), and EXP-12 retired with it.)
- The cases marked "Stage 2b restores ..." in EXP, FRM, COL, DOM and PAR, and the corpus's other cases.

---

<!-- nav -->
[← Porting to the stabilized mbse-schemas](README.md) · [Home](../../../README.md)
