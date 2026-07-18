# Technical notes

## Verified discovery

This method was verified locally on Windows with Plasticity 26.1.3.

Plasticity's bundled fonts were found under:

`C:\Program Files\Plasticity\app-26.1.3\resources\app\.webpack\renderer\img`

They are not TTF or OTF files. They are Three.js-style files named
`*.typeface-json`, each containing glyph metrics and vector outline commands.

Inspection of Plasticity's compiled renderer revealed the strings:

- `configPath`
- `.plasticity`
- `userFontsPath`
- `fonts`
- `.typeface-json`

The derived per-user directory is:

`~/.plasticity/fonts`

On Windows this normally expands to:

`C:\Users\USERNAME\.plasticity\fonts`

The directory may not exist until the user adds a custom font. It is safe to
create it. A full Plasticity restart may be required after installing files.

## Conversion format

Plasticity uses the same outline representation consumed by Three.js
`FontLoader`. Commands are stored as a compact string per glyph:

- `m x y` — move
- `l x y` — line
- `q x y controlX controlY` — quadratic curve
- `b x y control1X control1Y control2X control2Y` — cubic Bezier
- `z` — close path

The converter uses the Facetype.js scale:

`(1000 * 100) / (unitsPerEm * 72)`

The output contains a resolution of 1000, glyph advance widths, bounding
boxes, original font metadata, weight, and style.

## Why the user directory is preferred

Editing Plasticity's bundled renderer resources is unnecessary and fragile.
Application updates replace versioned directories under `Program Files`.
The per-user directory is version-independent and is explicitly referenced by
the renderer's font-loading code.

## Compatibility limits

- TTF and OTF outlines are supported.
- A font can only expose characters that it actually contains.
- Complex OpenType shaping, contextual alternates, and variable-font axes are
  not preserved as editable typography; Plasticity receives individual glyph
  outlines and metrics.
- Some fonts generate invalid or self-intersecting CAD geometry even when the
  typeface JSON itself is structurally valid.
- Plasticity can change this undocumented mechanism in future versions.

## Known successful fonts

The method was validated with these user-provided files, without distributing
the font binaries:

- Arame Bold — 448 glyphs
- DIN Pro Bold — 664 glyphs
- Oktah Round Black Italic — 1170 glyphs

All three included Latin, digits, and Cyrillic glyphs and passed the outline
validator with zero malformed commands.
