<div align="center">

# 🔤 Plasticity Custom Fonts

### Bring your own TTF and OTF typefaces into Plasticity

[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Plasticity 26.1.3](https://img.shields.io/badge/verified-Plasticity%2026.1.3-7c3aed)](https://www.plasticity.xyz/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Windows verified](https://img.shields.io/badge/Windows-verified-0078D4?logo=windows11&logoColor=white)](#-compatibility)

Convert TTF and OTF files into Plasticity-compatible `typeface-json` fonts,
validate their vector outlines, and install them without modifying the
Plasticity application bundle.

**No font files are included. Your fonts stay on your computer.**

</div>

---

## ✨ What this solves

Plasticity ships with a small built-in font collection and does not expose a
normal TTF/OTF import workflow. Plasticity 26.1.3 nevertheless contains a
per-user font loader that scans:

```text
~/.plasticity/fonts
```

for files ending in `.typeface-json`.

This project turns ordinary font outlines into that format, checks every
generated outline command, and installs the result into the persistent user
directory.

## 🚀 Quick start

### Windows PowerShell

```powershell
npm install
./install-fonts.ps1 "C:\Fonts\MyFont-Regular.ttf" "C:\Fonts\MyFont-Bold.otf"
```

Save any open Plasticity document, fully exit Plasticity, and launch it again.
The new font families should appear in the **Text** tool.

> [!IMPORTANT]
> Plasticity loads custom fonts at application startup. Do not force-close it
> while an unsaved model is open.

## 🧰 Command-line usage

### Convert and install

```powershell
node src/cli.js --install --force "C:\Fonts\MyFont.ttf" "C:\Fonts\OtherFont.otf"
```

### Convert without installing

```powershell
node src/cli.js --output converted "C:\Fonts\MyFont.ttf"
```

### Diagnose your setup

```powershell
npm run diagnose
```

The diagnostic command reports:

- the detected Plasticity application directory;
- the resolved per-user font directory;
- whether that directory exists;
- every installed custom `.typeface-json` file.

### Show all options

```powershell
node src/cli.js --help
```

## 🤖 Let Codex or Hermes do it

Give an AI coding agent this repository and the full local paths of your font
files. Then use a prompt like this:

> Read `AGENTS.md`. Convert and install these fonts into my local Plasticity
> installation. Validate the generated outlines. Do not publish or modify the
> original font files, and do not close Plasticity if an unsaved model is open.

The root-level [`AGENTS.md`](AGENTS.md) contains a short, safe, deterministic
workflow designed for Codex, Hermes, and other coding agents.

## 🧠 How it works

```text
TTF / OTF
   │
   ▼
opentype.js reads glyphs and metrics
   │
   ▼
Facetype-compatible outline conversion
   │
   ▼
Structural validator checks m / l / q / b / z commands
   │
   ▼
~/.plasticity/fonts/Family-Style.typeface-json
   │
   ▼
Restart Plasticity → font appears in the Text tool
```

Plasticity receives vector outlines and glyph metrics rather than the original
font binary. The converter supports both TrueType and CFF-flavored OpenType
outlines through [`opentype.js`](https://github.com/opentypejs/opentype.js).

## 📁 Installation path

| Platform | Default directory | Status |
|---|---|---|
| Windows | `C:\Users\USERNAME\.plasticity\fonts` | ✅ Physically verified |
| macOS | `~/.plasticity/fonts` | 🧪 Derived from application code |
| Linux | `~/.plasticity/fonts` | 🧪 Derived from application code |

> [!WARNING]
> Do not place custom files inside Plasticity's versioned `Program Files`
> directory. Application updates can replace bundled resources.

## ✅ Known successful fonts

The workflow was validated with user-owned copies of:

| Font | Glyphs | Latin | Cyrillic | Validator |
|---|---:|:---:|:---:|:---:|
| Arame Bold | 448 | ✅ | ✅ | `bad=0` |
| DIN Pro Bold | 664 | ✅ | ✅ | `bad=0` |
| Oktah Round Black Italic | 1,170 | ✅ | ✅ | `bad=0` |

The font binaries are intentionally not distributed by this repository.

## 🧪 Compatibility

- **Verified:** Windows 11 and Plasticity 26.1.3
- **Input:** `.ttf` and `.otf`
- **Output:** `.typeface-json`, resolution 1000
- **Runtime:** Node.js 18 or newer

Some limitations are inherent to outline-based text:

- a font can expose only the characters it actually contains;
- contextual alternates and variable-font axes are not preserved as editable
  typography;
- highly decorative or self-intersecting glyphs may still produce difficult
  CAD geometry even when the JSON is structurally valid;
- Plasticity may change this undocumented loader in future versions.

## 🔍 Troubleshooting

<details>
<summary><strong>The font does not appear</strong></summary>

1. Fully exit and reopen Plasticity.
2. Run `npm run diagnose`.
3. Confirm the generated file is listed under `~/.plasticity/fonts`.
4. Check that the source font contains the characters you need.

</details>

<details>
<summary><strong>A converted file already exists</strong></summary>

Use `--force` only when you intentionally want to replace it:

```powershell
node src/cli.js --install --force "C:\Fonts\MyFont.ttf"
```

</details>

<details>
<summary><strong>Plasticity creates broken geometry</strong></summary>

Try a simpler typeface. The validator confirms that the typeface JSON command
stream is valid; it cannot guarantee that every font outline is ideal for CAD
operations such as extrusion, filleting, or booleans.

</details>

## 🔐 Font licensing and privacy

You are responsible for ensuring that your font license permits your intended
use. This repository does not upload fonts or include font binaries. Its
`.gitignore` blocks TTF, OTF, TTC, OTC, WOFF, and WOFF2 files to reduce the risk
of accidentally publishing licensed assets.

## 📚 Technical details

See [`docs/technical-notes.md`](docs/technical-notes.md) for:

- the locally discovered Plasticity paths and loader strings;
- the `typeface-json` command format;
- the Facetype.js scaling formula;
- compatibility limits and verification evidence.

## 🙏 Credits

- [`opentype.js`](https://github.com/opentypejs/opentype.js) for parsing TTF
  and OTF files;
- [`Facetype.js`](https://github.com/gero3/facetype.js) for the original
  Three.js typeface conversion model;
- the Plasticity community members who kept asking for custom fonts.

## 📄 License

Released under the [MIT License](LICENSE). See
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for dependency attribution.

---

<div align="center">

Made for artists and designers who want more than the default font list. ✨

</div>
