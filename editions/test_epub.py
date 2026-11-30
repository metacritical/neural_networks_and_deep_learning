"""Check offline resources, links, and the Chapter 4 exercise in built editions."""
import posixpath
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]


def check(book):
    with ZipFile(book) as archive:
        assert archive.testzip() is None, book
        names = set(archive.namelist())
        documents = {name: ET.fromstring(archive.read(name)) for name in names
                     if name.endswith(".xhtml")}
        targets = {name: {node.get("id") for node in root.iter()}
                   for name, root in documents.items()}
        for name, root in documents.items():
            for node in root.iter():
                for attribute in ("href", "src", "{http://www.w3.org/1999/xlink}href"):
                    reference = node.get(attribute)
                    if not reference:
                        continue
                    url = urlsplit(reference)
                    if url.scheme or url.netloc:
                        continue
                    path = posixpath.normpath(posixpath.join(posixpath.dirname(name),
                                                            unquote(url.path))) if url.path else name
                    assert path in names, (book.name, name, reference)
                    if path in documents and url.fragment:
                        assert unquote(url.fragment) in targets[path], (book.name, name, reference)
                if node.tag.endswith("}li"):
                    assert "".join(node.itertext()).strip() or node.find(".//{*}img") is not None, (book.name, name)
        chapter = next(doc for doc in documents.values() if doc.find('.//*[@id="chap4"]') is not None)
        assert chapter.find('.//{*}img[@id="many_towers"]') is not None, book
        assert chapter.find(".//{*}canvas") is None, book
        heading = next(h for h in chapter.findall(".//{*}h4") if h.find('.//*[@id="problem_863961"]') is not None)
        section = next(s for s in chapter.findall(".//{*}section") if heading in list(s))
        assert len(section.findall("./{*}ul/{*}li/{*}ol/{*}li")) == 3, book


if __name__ == "__main__":
    for edition in ("", "-python3", "-ruby", "-javascript"):
        book = ROOT / "output" / f"neural-networks-and-deep-learning{edition}.epub"
        check(book)
        print(f"PASS {book.name}")
