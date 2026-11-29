"""Execute all printed lessons and full training entry points on a tiny IDX dataset."""
import gzip
import re
import shlex
import struct
import subprocess
import tempfile
from html.parser import HTMLParser
from pathlib import Path

EDITIONS = Path(__file__).resolve().parent


def make_idx(directory, prefix, count):
    images = bytes(255 if pixel % 28 == 4 + 3 * (sample % 2) else 0
                   for sample in range(count) for pixel in range(784))
    labels = bytes(sample % 2 for sample in range(count))
    for suffix, data in (
        ("images-idx3-ubyte", struct.pack(">4I", 2051, count, 28, 28) + images),
        ("labels-idx1-ubyte", struct.pack(">2I", 2049, count) + labels),
    ):
        (directory / f"{prefix}-{suffix}.gz").write_bytes(gzip.compress(data))


def run(edition, command, script, args, pattern):
    result = subprocess.run(
        [*command, script, *args], cwd=EDITIONS / edition,
        capture_output=True, timeout=120, text=True,
    )
    if result.returncode or not re.search(pattern, result.stdout, re.MULTILINE):
        raise RuntimeError(f"{edition}/{script}: {result.stdout}\n{result.stderr}")
    print(f"PASS {edition}/{script} {' '.join(args[1:])}", flush=True)


class PrintedCommands(HTMLParser):
    def __init__(self):
        super().__init__()
        self.commands = []
        self.inside = False
        self.command = ""

    def handle_starttag(self, tag, attributes):
        if tag == "code" and dict(attributes).get("class") == "example-command":
            self.inside = True
            self.command = ""

    def handle_data(self, data):
        if self.inside:
            self.command += data

    def handle_endtag(self, tag):
        if tag == "code" and self.inside:
            self.commands.append(shlex.split(self.command))
            self.inside = False


def test_printed_commands(edition, command, directory):
    path = EDITIONS.parent / "source" / f"{edition}-print.html"
    parser = PrintedCommands()
    parser.feed(path.read_text())
    assert len(parser.commands) == 20, (edition, len(parser.commands))
    for entry in parser.commands:
        assert entry[:len(command)] == command, entry
        script, *args = entry[len(command):]
        args = [str(directory) if arg == "/path/to/mnist" else arg for arg in args]
        run(edition, command, script, args, r"\S")


def main():
    with tempfile.TemporaryDirectory() as temporary:
        directory = Path(temporary)
        make_idx(directory, "train", 12)
        make_idx(directory, "t10k", 4)
        for edition, extension, command in (
            ("ruby", "rb", ["bundle", "exec", "ruby"]),
            ("javascript", "mjs", ["node"]),
        ):
            for number, pattern in enumerate((
                r"^Epoch 1: [0-2]/2$", r"\[\s*3, 1\s*\].*\[\s*2, 1\s*\]",
                r"^Epoch 1: [0-2]/2$", r"^1(?:\.0)?\n0(?:\.0)?$",
                r"^\[?8[, ]", r"\[\s*(?:\d,\s*){9}\d\s*\]",
            ), 1):
                args = [str(directory), "1"] if number in (1, 3) else [str(directory)] if number == 6 else []
                run(edition, command, f"lesson-{number}.{extension}", args, pattern)
            for model in ("dense", "regularized", "conv"):
                run(edition, command, f"train.{extension}", [str(directory), model, "1", "10"],
                    r"^[0-4]/4 test$")
            run(edition, command, f"depth-study.{extension}", [str(directory), "1", "10"],
                r"^Depth 4, epoch 1: [0-2]/2$")
            test_printed_commands(edition, command, directory)


if __name__ == "__main__":
    main()
