"""Build the English or Russian Windows x64 executable from an MSVC developer prompt."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import subprocess
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
BUILD = ROOT / "build"
VERSION = "1.0.2903.40"
SHA256 = "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74"
URL = (f"https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/{VERSION}/"
       f"microsoft.web.webview2.{VERSION}.nupkg")


def sdk():
    package = BUILD / "webview2.nupkg"
    if not package.exists():
        with urllib.request.urlopen(URL, timeout=90) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != SHA256:
            raise ValueError("Unexpected WebView2 download")
        package.write_bytes(data)
    if hashlib.sha256(package.read_bytes()).hexdigest() != SHA256:
        raise ValueError("WebView2 package checksum mismatch")
    with zipfile.ZipFile(package) as archive:
        for name in archive.namelist():
            if name.startswith("build/native/include/") or name == "build/native/x64/WebView2LoaderStatic.lib":
                archive.extract(name, BUILD)
    return BUILD / "build/native"


def build(lang):
    BUILD.mkdir(exist_ok=True)
    native = sdk()
    target = BUILD / lang
    target.mkdir(exist_ok=True)
    strings = json.loads((SRC / "ru.json").read_text(encoding="utf-8-sig"))

    def read(name):
        text = (SRC / name).read_text(encoding="utf-8-sig")
        def translate(match):
            key = match[1]
            return strings[key] if lang == "ru" else key
        return re.sub(r"\[\[([a-zA-Z][^\[\]\n]*)\]\]", translate, text)

    page = read("index.html").replace("@@STYLE@@", read("app.css")).replace("@@SCRIPT@@", read("app.js"))
    if ')ONYX"' in page:
        raise ValueError("Reserved C++ string delimiter in page")
    parts = [page[i:i+3000] for i in range(0, len(page), 3000)]
    literal = "\n".join('LR"ONYX(' + part + ')ONYX"' for part in parts)
    (target / "page.inc").write_text("const wchar_t* page =\n" + literal + ";\n", encoding="utf-8")
    (target / "Onyx.cpp").write_text(read("Onyx.cpp"), encoding="utf-8")
    subprocess.run(["rc", "/nologo", "/fo", str(target / "Onyx.res"), "/i", str(SRC),
                    str(SRC / "Onyx.rc")], cwd=target, check=True)
    name = "Onyx.exe" if lang == "en" else "Onyx-ru.exe"
    subprocess.run(["cl", "/nologo", "/std:c++20", "/utf-8", "/EHsc", "/MT", "/O2",
                    "/I" + str(native / "include"), "/I" + str(SRC),
                    *(["/DONYX_RU"] if lang == "ru" else []), "Onyx.cpp", "Onyx.res", "advapi32.lib",
                    str(native / "x64/WebView2LoaderStatic.lib"), "/Fe:" + name,
                    "/link", "/SUBSYSTEM:WINDOWS", "/MANIFEST:EMBED"], cwd=target, check=True)
    print(target / name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lang", choices=["en", "ru"], default="en")
    build(parser.parse_args().lang)
