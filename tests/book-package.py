"""Self-contained EPUB and PreTeXt import checks. Run with python tests/book-package.py."""
from io import BytesIO
from pathlib import Path
import sys
import unittest
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "book"))
from package_reader import package


def make_book(body="<p>Part B</p>", href="a.xhtml"):
    output = BytesIO()
    with ZipFile(output, "w") as z:
        z.writestr("mimetype", "application/epub+zip")
        z.writestr("META-INF/container.xml", '<container><rootfiles><rootfile full-path="OPS/doc.opf"/></rootfiles></container>')
        z.writestr("OPS/doc.opf", f'''<package version="3.0"><manifest>
        <item id="a" href="{href}" media-type="application/xhtml+xml"/>
        <item id="b" href="b.xhtml" media-type="application/xhtml+xml"/>
        <item id="logo" href="i.png" media-type="image/png"/>
        </manifest><spine><itemref idref="b"/><itemref idref="a"/></spine></package>''')
        z.writestr("OPS/a.xhtml", '<html><body><img src="i.png" alt="plot"/></body></html>')
        z.writestr("OPS/b.xhtml", f'<html xmlns="http://www.w3.org/1999/xhtml"><body>{body}</body></html>')
        z.writestr("OPS/i.png", b"opaque fixture")
    return output.getvalue()


class ImportTests(unittest.TestCase):
    def test_order_and_math(self):
        parts = package(make_book('<p id="q">A<math><semantics><annotation encoding="application/x-tex">x^2</annotation></semantics></math>B</p>'), 'epub')
        self.assertEqual([p["path"] for p in parts], ["OPS/b.xhtml", "OPS/a.xhtml"])
        self.assertEqual(parts[0]["blocks"][1]["source"], "x^2")
        self.assertEqual(parts[0]["blocks"][2]["source"], "B")
        self.assertEqual(parts[1]["blocks"][0]["resource"], "OPS/i.png")
        self.assertEqual(len(parts[1]["blocks"][0]["digest"]), 64)

    def test_proof(self):
        doc = b'<chapter xml:id="c"><theorem xml:id="t"><proof><p>Use <m>x+1</m>.</p></proof></theorem></chapter>'
        rows = package(doc, "pretext")[0]["blocks"]
        self.assertEqual(rows[2]["parent"], "t")
        self.assertEqual(rows[4]["kind"], "math")

    def test_unsupported_documents(self):
        tex = '<annotation encoding="application/x-tex">x</annotation>'
        for page in ['<script/>', '<p onclick="f()">X</p>', '<math><mi>x</mi></math>',
                     '<math>'+tex+tex+'</math>', '<math>'+tex.replace('>x<', '>x<mi>y</mi><')+'</math>',
                     '</body><body><p>Extra</p>',
                     '<img src="absent.png"/>', '<p id="a"/><p id="a"/>', '<iframe/>']:
            with self.assertRaises(ValueError):
                package(make_book(page), "epub")
        with self.assertRaises(ValueError):
            package(make_book(href="../a.xhtml"), "epub")
        for data in [b'<!DOCTYPE chapter><chapter/>', b'<chapter>'+b'<p>'*50+b'</p>'*50+b'</chapter>']:
            with self.assertRaises(ValueError):
                package(data, "pretext")


if __name__ == "__main__":
    unittest.main()
