"""MSB v1 reference builder. Standard library only, never reads MathIR output."""
from collections import Counter
from hashlib import sha256
from html import unescape
from pathlib import Path
import argparse
import json
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DEST = ROOT / "benchmarks/msb-v1"
BOOKS = ROOT / "books"
JULIA = "calculus-with-julia"


def read(path):
    return path.read_text(encoding="utf-8")


def digest(text):
    return sha256(text.encode("utf-8")).hexdigest()


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def formulas():
    def elements(nodes):
        for node in nodes:
            if isinstance(node, list):
                if node[0] == "math":
                    yield node[1]
                yield from elements(node[2:])

    for book in ["random", "ims"]:
        manifest = json.loads(read(BOOKS / book / "manifest.json"))
        for chapter in manifest["chapters"]:
            slug = chapter["id"]
            content = json.loads(read(BOOKS / book / "en" / (slug + ".json")))
            for obj in elements(content["tree"]):
                yield (book, slug, obj["id"], obj["tex"], content.get("macros", {}))
    for chapter in json.loads(read(BOOKS / "julia/index.json")):
        if chapter["kind"] == "setup":
            continue
        slug = chapter["slug"]
        html = read(BOOKS / "julia/en" / (slug + ".html"))
        for key, raw in re.findall(r'<span id="(math-[0-9]+)" class="math (?:display|inline)">([^<]*)</span>', html):
            yield (JULIA, slug, key, unescape(raw), {})


# A deliberately small independent grammar. Trees, free variables and type
# obligations are computed here, never by the application under evaluation.
TOKEN = re.compile(r"\\[A-Za-z]+|\\.|[0-9]+(?:\.[0-9]+)?|\.[0-9]+|[^\s]")
NAME = re.compile(r"[a-zA-Z]|\\(?:alpha|beta|gamma|delta|epsilon|theta|lambda|mu|sigma|phi|omega|nu|tau|eta|rho|psi|xi|chi|zeta|kappa|Delta|Gamma|Theta|Phi|Omega|Sigma|Psi)")
NUM = re.compile(r"[0-9]+(?:\.[0-9]+)?|\.[0-9]+")
TRIG = {chr(92)+x for x in "sin cos tan exp ln log arcsin arccos arctan cosh sinh tanh cot sec csc".split()}
REL = {"=": "Equal", "<": "Less", ">": "Greater", r"\lt": "Less", r"\gt": "Greater",
       r"\le": "LessEqual", r"\leq": "LessEqual", r"\ge": "GreaterEqual", r"\geq": "GreaterEqual",
       r"\neq": "NotEqual", r"\ne": "NotEqual"}


class Outside(Exception):
    pass


class Grammar:
    def __init__(self, raw, book, macros):
        # A benchmark condition, not a claim about the author's intended use:
        # undeclared single-letter operands range over R. No function guesses.
        if book == "ims":
            raw = re.sub(r"[.,]$", "", raw.strip())
            if re.search(r"(?<![\\A-Za-z])(?:df|SE|SD)(?![A-Za-z])", raw):
                raise Outside
        if len(raw) > 300 or re.search(r"(?<![\\A-Za-z])(?:[A-Za-z]{3,}|d[A-Za-z])", raw):
            raise Outside
        if re.search(r"\^\s*\{\s*\(", raw):
            raise Outside
        self.tokens = [t for t in TOKEN.findall(raw) if t not in {r"\,", r"\;", r"\!", r"\ ", r"\quad"}]
        if any(t in macros for t in self.tokens):
            raise Outside
        self.tokens.reverse()
        self.risk = set()
        self.book = book

    def peek(self):
        return self.tokens[-1] if self.tokens else ""

    def take(self, match=None):
        if not self.tokens or match and match != self.peek():
            raise Outside
        return self.tokens.pop()

    def goal(self):
        lhs = self.addition()
        if self.peek() in REL:
            op = REL[self.take()]
            tree = [op, lhs, self.addition()]
            sort = "boolean"
        else:
            tree, sort = lhs, "scalar"
        if self.tokens:
            raise Outside
        return tree, sort

    def addition(self):
        a = self.product()
        while self.peek() in {"+", "-"}:
            a = ["Add" if self.take() == "+" else "Subtract", a, self.product()]
        return a

    def product(self):
        a = self.unary()
        while True:
            t = self.peek()
            if t in {"*", "/", r"\cdot", r"\times"}:
                op = {"*": "Multiply", "/": "Divide", r"\cdot": "Dot", r"\times": "Times"}[self.take()]
            elif NAME.fullmatch(t) or t in TRIG or t in {r"\pi", r"\sqrt", r"\frac", "(", r"\dfrac"}:
                # x/ab, x(y), e^x and f'(x) require other conventions.
                if a[0] == "Divide" or t == "(" and a[0] in {"Symbol", "Prime", "Subscript"}:
                    raise Outside
                op = "Multiply"
            else:
                return a
            b = self.unary()
            if op == "Divide" and b[0] == "Number" and float(b[1]) == 0:
                self.risk.add("zero-denominator")
            a = [op, a, b]

    def unary(self):
        if self.peek() in {"+", "-"}:
            return ["Negate" if self.take() == "-" else "Positive", self.unary()]
        a = self.atom()
        if self.peek() == "_":
            self.take()
            if a[0] != "Symbol":
                raise Outside
            self.risk.add("index-or-label")
            a = ["Subscript", a, self.script()]
        while self.peek() == "'":
            self.take()
            self.risk.add("prime-notation")
            a = ["Prime", a]
        if a[0] in {"Subscript", "Prime"} and self.peek() == "(":
            raise Outside
        if self.peek() == "^":
            self.take()
            if a == ["Symbol", "e"]:
                raise Outside
            a = ["Power", a, self.script()]
        if self.peek() == r"\%" and self.book == "ims":
            self.take()
            a = ["Percent", a]
        return a

    def script(self):
        if self.peek() == "{":
            return self.group()
        if len(self.peek()) == 1 or NAME.fullmatch(self.peek()):
            return self.atom()
        raise Outside

    def group(self):
        bracket = self.take()
        if bracket not in {"(", "{"}:
            raise Outside
        a = self.addition()
        self.take(")" if bracket == "(" else "}")
        return a

    def atom(self):
        if self.peek() in {"(", "{"}:
            return self.group()
        t = self.take()
        if NAME.fullmatch(t):
            return ["Symbol", t]
        if NUM.fullmatch(t):
            return ["Number", t]
        if t == r"\pi":
            return ["Constant", t]
        if t in {r"\frac", r"\dfrac", r"\tfrac"}:
            a, b = self.group(), self.group()
            if b[0] == "Number" and float(b[1]) == 0:
                self.risk.add("zero-denominator")
            return ["Divide", a, b]
        if t == r"\sqrt":
            return ["Sqrt", self.script()]
        if t in TRIG:
            return ["Apply", ["Function", t], self.group()]
        if t in {r"\sum", r"\prod", r"\lim"}:
            self.take("_")
            self.take("{")
            name = self.take()
            if not NAME.fullmatch(name):
                raise Outside
            self.take(r"\to" if t == r"\lim" else "=")
            bounds = [self.addition()]
            self.take("}")
            if t != r"\lim":
                self.take("^")
                bounds.append(self.script())
            term = self.product()
            if self.peek() in {"+", "-"}:
                raise Outside
            op = {r"\sum": "Sum", r"\prod": "Product", r"\lim": "Limit"}[t]
            return [op+"@"+name, *bounds, term]
        raise Outside


def describe(tree):
    # Alpha-renaming and all numeric substitutions share one family. Preserve
    # the equality pattern of names, operator argument order and function kind.
    names = {}
    free, bindings = set(), []
    def variable(name):
        return names.setdefault(name, len(names))

    def visit(node, bound):
        op, *args = node
        if op == "Symbol":
            if args[0] not in bound:
                free.add(args[0])
            return ["Symbol", variable(args[0])]
        if op == "Number":
            return ["Number"]
        binder = op.partition("@")[2]
        if binder:
            bindings.append(binder)
            op = op.split("@")[0] + "@" + str(variable(binder))
        return [op] + [visit(x, bound | {binder} if i == len(args)-1 else bound)
                       if isinstance(x, list) else x for i, x in enumerate(args)]
    family = digest(compact(visit(tree, set())))
    return family, sorted(free), bindings


def subject(book, chapter):
    if book != JULIA:
        return "probability"
    if chapter.startswith("odes-") or chapter.endswith("differential-equations"):
        return "ode"
    if chapter.endswith(("vectors", "matrices", "linear-algebra")):
        return "linear"
    if any(k in chapter for k in ["numeric", "newtons-method", "bisection", "floating-point"]):
        return "numerical"
    return "calculus"


def known_debug():
    # Exclude pre-existing benchmark anchors, unit-test sources and variants.
    files = [HERE / "review.mjs", *(ROOT / "tests").glob("*.test.ts")]
    text = "\n".join(read(f) for f in files).replace("\\\\", "\\")
    families = set()
    for match in re.finditer(r"""(["'])([^"'\n]{2,300})\1""", text):
        for book in [JULIA, "ims"]:
            try:
                tree, _ = Grammar(match[2], book, {}).goal()
                families.add(describe(tree)[0])
            except Outside:
                pass
    return set(re.findall(r"(?:[a-z0-9-]+#)?math-[a-z0-9-]+", text)), families


def candidates(debug, blocked):
    for book, chapter, key, raw, macros in formulas():
        if (chapter+"#"+key if book == JULIA else key) in debug:
            continue
        try:
            grammar = Grammar(raw, book, macros)
            tree, sort = grammar.goal()
        except Outside:
            continue
        if tree[0] in {"Symbol", "Number", "Constant"}:
            continue
        family, free, bindings = describe(tree)
        if family in blocked:
            continue
        if grammar.risk:
            sort = None
        anchor = f"{book}/{chapter}#{key}"
        cls = "ambiguity" if grammar.risk else "binding" if bindings else "relation" if sort=="boolean" else "arithmetic"
        yield dict(anchor=anchor, source=raw, sha256=digest(raw), family=family,
                   subject=subject(book, chapter), stratum=cls, evidence="developer-grammar",
                   given="real-operands", tree=tree, free=free, bindings=bindings,
                   sort=sort, risks=sorted(grammar.risk))


def select(rows):
    unique = {}
    for r in sorted(rows, key=lambda x: digest("msb-v1/" + x["anchor"])):
        unique.setdefault(r["family"], r)
    return list(unique.values())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--freeze", action="store_true", help="write once, refuses to replace a frozen benchmark")
    parser.add_argument("--development", action="store_true", help="generate only the disjoint development file")
    args = parser.parse_args()
    lock = DEST / "manifest.json"
    if lock.exists() and (args.freeze or args.development):
        raise SystemExit("MSB v1 already frozen. Create a new version for new references.")
    if not lock.exists() and not (args.freeze or args.development):
        raise SystemExit("Missing reference lock")
    DEST.mkdir(exist_ok=True)
    exclusion = DEST / "debug-exclusion.json"
    if not exclusion.exists() and (args.freeze or args.development):
        anchors, families = known_debug()
        exclusion.write_bytes((compact([sorted(anchors), sorted(families)])+"\n").encode())
    debug, blocked = map(set, json.loads(read(exclusion)))
    challenge = DEST / "challenge.json"
    curated = json.loads(read(challenge))
    families = set()
    for r in curated:
        family, free, bindings = describe(r["tree"])
        if family in families or family in blocked or (free, bindings) != (r["free"], r["bindings"]):
            raise SystemExit("Review challenge " + r["stratum"])
        families.add(family)
    pool = select(candidates(debug, blocked | families))
    # Assigned on the first development draw, before grammar refinement.
    # Families removed by the refinement cannot reappear in the frozen split.
    assigned = DEST / "development-families.json"
    dev_families = set(json.loads(read(assigned)))
    if dev_families & families:
        raise SystemExit("Development/challenge overlap")
    splits = {"development": [], "frozen": []}
    for row in pool:
        splits["development" if row["family"] in dev_families else "frozen"].append(row)
    files = {p.name: digest(read(p)) for p in (exclusion, assigned)}
    for split, rows in splits.items():
        if split == "frozen" and args.development:
            continue
        path = DEST / (split+".jsonl")
        data = "".join(compact(r) + "\n" for r in rows)
        if args.freeze or args.development:
            path.write_bytes(data.encode())
        if read(path) != data:
            raise SystemExit("Changed references: "+split)
        files[path.name] = digest(data)
        print(split, len(rows), Counter((r["anchor"].split("/")[0], r["stratum"]) for r in rows))
    if args.development:
        return
    if len(splits["frozen"]) < 1200:
        raise SystemExit("Insufficient unique reference families")
    files[challenge.name] = digest(read(challenge))
    manifest = dict(id="MSB-v1", files=files, generator=digest(read(Path(__file__))),
                    development=len(splits["development"]), frozen=len(splits["frozen"]),
                    challenge=len(json.loads(read(challenge))), expertApprovals=0)
    if args.freeze:
        lock.write_bytes((json.dumps(manifest, indent=2)+"\n").encode())
    if json.loads(read(lock)) != manifest:
        raise SystemExit("Reference lock mismatch")


if __name__ == "__main__":
    main()
