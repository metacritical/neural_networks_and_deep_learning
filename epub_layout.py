"""Add the preferred reading layout to Pandoc's EPUB package."""
from pathlib import Path
import sys
from zipfile import ZipFile

book = Path(sys.argv[1])
temporary = book.with_suffix(".epub.tmp")
with ZipFile(book) as source, ZipFile(temporary, "w") as destination:
    for entry in source.infolist():
        data = source.read(entry)
        if entry.filename == "EPUB/content.opf":
            marker = b"</metadata>"
            assert data.count(marker) == 1
            data = data.replace(marker, b'<meta property="rendition:layout">reflowable</meta>\n'
                                b'    <meta property="rendition:spread">none</meta>\n  ' + marker)
        destination.writestr(entry, data)
temporary.replace(book)
