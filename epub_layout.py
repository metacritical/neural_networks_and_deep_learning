"""Add the preferred reading layout to Pandoc's EPUB package."""
from pathlib import Path
import re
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
        elif entry.filename == "EPUB/nav.xhtml":
            # Pandoc copies chapter-relative formula URLs into the top-level TOC.
            data = data.replace(b'src="../media/', b'src="media/')
        elif entry.filename.endswith(".xhtml"):
            # Keep the original whitespace when readers copy a highlighted line.
            data = re.sub(rb'(<a href="#cb[0-9]+-[0-9]+"[^>]*></a>)( +)',
                          rb'\1<span class="code-indent">\2</span>', data)
        destination.writestr(entry, data)
temporary.replace(book)
