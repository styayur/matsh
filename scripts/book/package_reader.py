"""Convert a bounded PreTeXt chapter or EPUB spine to data for BookIR.
No extraction to disk, HTML rendering, network requests or macro execution.
"""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED

MAX_TOTAL = 16 << 20
MAX_XML = 1_000_000


def require(ok, message):
    if not ok:
        raise ValueError(message)


def xml(data):
    require(len(data) <= MAX_XML, "XML size")
    source = data.decode("utf-8-sig")
    require(not re.search(r'<!\s*(?:DOCTYPE|ENTITY)|<\?(?!xml\s)', source, re.I), "active XML")
    root = ET.fromstring(source)
    pending = [(root, 0)]
    count = 0
    while pending:
        element, depth = pending.pop()
        count += 1
        require(count <= 20000 and depth <= 48, "XML complexity")
        element.tag = element.tag.rsplit('}', 1)[-1]
        require(element.tag.lower() not in {"script", "iframe", "object", "embed", "style", "include"},
                "unsupported active content")
        require(all(not key.lower().startswith("on") for key in element.attrib), "active attribute")
        pending.extend((child, depth+1) for child in element)
    return root


def path(value):
    require(isinstance(value, str) and re.fullmatch(r'(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9]+)?', value),
            "unsupported package path")
    return value


def relative(parent, value):
    return path(parent.rpartition('/')[0] + '/' + path(value) if '/' in parent else path(value))


def chapter(root, name, raw, images):
    """Retain an exact UTF-8 document beside the ordered, inert reading blocks."""
    rows = []
    seen = set()
    xmlid = "{http://www.w3.org/XML/1998/namespace}id"
    kinds = dict(title="heading", h1="heading", h2="heading", h3="heading", h4="heading",
                 p="paragraph", m="math", me="math", men="math", math="math", pre="cell",
                 image="image", img="image", proof="proof", definition="definition",
                 example="example", theorem="theorem", exercise="exercise", solution="solution",
                 figure="figure", table="table", statement="unit", caption="paragraph")
    wrappers = {"chapter", "section", "subsection", "article", "body", "main", "div", "aside",
                "em", "strong", "span", "a", "li", "ul", "ol", "blockquote", "code", "b", "i",
                "br", "sub", "sup", "tr", "td", "th", "thead", "tbody", "figcaption"}
    def visit(node, parent=None):
        tag = node.tag
        kind = kinds.get(tag)
        require(kind or tag in wrappers, "unsupported block " + tag)
        anchor = node.get(xmlid, node.get("id"))
        if kind or anchor or (node.text or "").strip():
            anchor = anchor if anchor is not None else "block-" + str(len(rows)+1)
            require(anchor and anchor not in seen, "duplicate anchor")
            seen.add(anchor)
            row = {"kind": kind or "unit", "id": anchor}
            if parent:
                row["parent"] = parent
            if kind == "math":
                if tag == "math":
                    annotations = node.findall('.//annotation[@encoding="application/x-tex"]')
                    require(len(annotations) == 1 and len(annotations[0]) == 0, "MathML requires one plain TeX annotation")
                    row["source"] = annotations[0].text
                else:
                    require(len(node) == 0, "composite formula")
                    row["source"] = node.text
                require(row["source"] and row["source"].strip(), "empty formula")
            elif kind == "image":
                resource = relative(name, node.get("source", node.get("src")))
                row["resource"] = resource
                row["source"] = node.get("alt", node.findtext("description", ""))
                if images is not None:
                    require(resource in images, "missing image")
                    row["digest"] = images[resource]
            elif kind == "cell":
                row["source"] = "".join(node.itertext())
            else:
                row["source"] = node.text or ""
            rows.append(row)
            parent = anchor
        if kind not in {"math", "image", "cell"}:
            for child in node:
                visit(child, parent)
                if (child.tail or "").strip():
                    fragment = ET.Element("span")
                    fragment.text = child.tail
                    visit(fragment, parent)
    visit(root)
    require(rows, "empty chapter")
    fingerprint = sha256(raw).hexdigest()
    binding = json.dumps([name, fingerprint, rows], ensure_ascii=False, separators=(",", ":"))
    return {"path": name, "raw": raw.decode("utf-8"), "blocks": rows,
            "sha256": fingerprint, "blocksSha256": sha256(binding.encode()).hexdigest()}


def package(data, kind):
    require(0 < len(data) <= MAX_TOTAL, "package size")
    if kind == "pretext":
        root = xml(data)
        require(root.tag in {"chapter", "section", "article"}, "expected PreTeXt chapter")
        return [chapter(root, "chapter.ptx", data, None)]
    require(kind == "epub", "unknown package")
    with ZipFile(BytesIO(data)) as book:
        members = book.infolist()
        require(0 < len(members) <= 512, "member budget")
        names = set()
        remaining = MAX_TOTAL
        for item in members:
            require(item.filename == item.orig_filename and item.filename not in names, "duplicate or invalid member")
            path(item.filename.removesuffix('/'))
            names.add(item.filename)
            require(not item.flag_bits & 1 and item.compress_type in {ZIP_STORED, ZIP_DEFLATED}, "compression")
            remaining -= item.file_size
            require(remaining >= 0, "expansion budget")
        require(members[0].filename == "mimetype" and members[0].compress_type == ZIP_STORED
                and book.read("mimetype") == b"application/epub+zip", "EPUB mimetype")
        container = xml(book.read("META-INF/container.xml"))
        roots = container.findall("./rootfiles/rootfile")
        require(container.tag == "container" and len(roots) == 1, "single rendition required")
        opf = path(roots[0].get("full-path"))
        info = xml(book.read(opf))
        require(info.tag == "package" and info.get("version") == "3.0"
                and len(info.findall("manifest")) == len(info.findall("spine")) == 1, "expected EPUB 3")
        manifest, images = {}, {}
        for item in info.findall("./manifest/item"):
            key, media = item.get("id"), item.get("media-type")
            require(key and key not in manifest, "manifest id")
            href = relative(opf, item.get("href"))
            require(href in names, "manifest resource")
            manifest[key] = (href, media)
            if media in {"image/png", "image/jpeg", "image/webp"}:
                images[href] = sha256(book.read(href)).hexdigest()
        results, seen = [], set()
        for ref in info.findall("./spine/itemref"):
            name, media = manifest[ref.get("idref")]
            require(media == "application/xhtml+xml" and name not in seen, "unsupported spine")
            seen.add(name)
            raw = book.read(name)
            doc = xml(raw)
            bodies = doc.findall("body")
            require(doc.tag == "html" and len(bodies) == 1, "expected a single XHTML body")
            results.append(chapter(bodies[0], name, raw, images))
        require(results, "empty spine")
        return results


if __name__ == "__main__":
    with Path(sys.argv[2]).open("rb") as stream:
        chapters = package(stream.read(MAX_TOTAL+1), sys.argv[1])
    json.dump(chapters, sys.stdout, ensure_ascii=True, separators=(",", ":"))
