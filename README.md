<p align="center"><img src="icons/icon.svg" width="120" alt="SUB"></p>

<h1 align="center">Multilingual Subtitles</h1>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/badge/Download-latest%20release-ffd866?style=for-the-badge" alt="Download latest release"></a>
</p>

A silly vibecoded thing, because I wanted to watch **Heidi in German** with half-decent subtitles to practise.

![Heidi on YouTube with German subtitles on top and English below](docs/heidi.webp)

## What it does

- **Two languages at once** on YouTube, one above the other.
- **Whole lines**, not word by word. Full sentences when the captions have punctuation (Heidi's auto-generated ones don't, oh well).
- **Click a word**: the video pauses and a dictionary opens.
- Works with creator and auto-generated subtitles. If the second language is missing, YouTube translates it.
- English, Chinese, Hindi, Spanish, French, Arabic, Portuguese and German.

The **SUB** button in the player turns it on and off; the arrow next to it opens the settings.
Shortcuts: `Alt+G` on/off, `Alt+E` show/hide the bottom language.

## Install

1. Download the ZIP from the [latest release](../../releases/latest) and unzip it into a folder you won't delete.
2. Open `opera://extensions` or `chrome://extensions` and turn on developer mode.
3. Click "Load unpacked" and choose that folder.

Tested in Opera GX. Chrome and Edge should work too, but are untested.

## Limits

- The video needs subtitles in the top language.
- It doesn't work on Shorts.
- It depends on how YouTube loads its subtitles, so it may break if they change that.

## Build the ZIP

```
python build.py
```

---

Not affiliated with YouTube or Google. [Privacy](PRIVACY.md): it collects nothing.
