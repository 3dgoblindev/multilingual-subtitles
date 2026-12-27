"""Crea dist/multilingual-subtitles-<versión>.zip con solo lo que necesita la tienda."""
import json, pathlib, zipfile

root = pathlib.Path(__file__).parent
version = json.loads((root / 'manifest.json').read_text('utf-8'))['version']
files = ['manifest.json', 'content.js', 'style.css', *(f'icons/{n}.png' for n in (16, 32, 48, 128)),
         '_locales/en/messages.json', '_locales/es/messages.json']
(root / 'dist').mkdir(exist_ok=True)
target = root / 'dist' / f'multilingual-subtitles-{version}.zip'
with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as package:
    for name in files:
        package.write(root / name, name)
print(target)
