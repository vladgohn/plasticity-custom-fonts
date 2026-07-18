#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const opentype = require('opentype.js');

const DEFAULT_TARGET = path.join(os.homedir(), '.plasticity', 'fonts');
const FACETYPE_SCALE_RESOLUTION = 1000;

function usage() {
  return `Plasticity custom-font converter

Usage:
  node src/cli.js [options] FONT [FONT ...]
  node src/cli.js --diagnose

Options:
  --install       Copy converted fonts into Plasticity's user font directory
  --force         Overwrite an existing converted font with the same name
  --output DIR    Conversion output directory (default: ./converted)
  --target DIR    Override Plasticity's user font directory
  --diagnose      Print detected paths, versions, and installed custom fonts
  --help          Show this help

Examples:
  node src/cli.js --install --force "C:\\Fonts\\My Font.ttf"
  node src/cli.js --output converted font-one.ttf font-two.otf
`;
}

function parseArgs(argv) {
  const options = {
    install: false,
    force: false,
    diagnose: false,
    help: false,
    output: path.resolve('converted'),
    target: DEFAULT_TARGET,
    fonts: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--install') options.install = true;
    else if (arg === '--force') options.force = true;
    else if (arg === '--diagnose') options.diagnose = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--output' || arg === '--target') {
      const value = argv[++i];
      if (!value) throw new Error(`${arg} requires a directory`);
      options[arg.slice(2)] = path.resolve(value);
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      options.fonts.push(path.resolve(arg));
    }
  }
  return options;
}

function englishName(nameTable, key) {
  const item = nameTable?.windows?.[key]
    || nameTable?.unicode?.[key]
    || nameTable?.macintosh?.[key]
    || nameTable?.[key];
  if (!item) return '';
  if (typeof item === 'string') return item;
  return item.en || Object.values(item)[0] || '';
}

function readableFilename(familyName, styleName, inputFile) {
  const fallback = path.basename(inputFile, path.extname(inputFile));
  return (`${familyName || fallback}-${styleName || 'Regular'}`)
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '') || fallback;
}

function convertFont(font) {
  // Facetype.js uses 100 points at 72 DPI and a typeface resolution of 1000.
  const scale = (FACETYPE_SCALE_RESOLUTION * 100)
    / ((font.unitsPerEm || 2048) * 72);
  const result = { glyphs: {} };

  for (let i = 0; i < font.glyphs.length; i++) {
    const glyph = font.glyphs.get(i);
    const unicodes = [];
    if (glyph.unicode !== undefined) unicodes.push(glyph.unicode);
    for (const unicode of glyph.unicodes || []) {
      if (!unicodes.includes(unicode)) unicodes.push(unicode);
    }

    for (const unicode of unicodes) {
      const token = {
        ha: Math.round((glyph.advanceWidth || 0) * scale),
        x_min: Number.isFinite(glyph.xMin) ? Math.round(glyph.xMin * scale) : null,
        x_max: Number.isFinite(glyph.xMax) ? Math.round(glyph.xMax * scale) : null,
        o: '',
      };

      for (const sourceCommand of glyph.path.commands) {
        const command = { ...sourceCommand };
        if (command.type.toLowerCase() === 'c') command.type = 'b';
        token.o += `${command.type.toLowerCase()} `;
        for (const suffix of ['', '1', '2']) {
          const x = command[`x${suffix}`];
          const y = command[`y${suffix}`];
          if (x !== undefined && y !== undefined) {
            token.o += `${Math.round(x * scale)} ${Math.round(y * scale)} `;
          }
        }
      }
      result.glyphs[String.fromCodePoint(unicode)] = token;
    }
  }

  const familyName = englishName(font.names, 'preferredFamily')
    || englishName(font.names, 'fontFamily')
    || font.familyName
    || 'Unknown Font';
  const styleName = englishName(font.names, 'preferredSubfamily')
    || englishName(font.names, 'fontSubfamily')
    || font.styleName
    || 'Regular';
  const weight = font.tables.os2?.usWeightClass;

  result.familyName = familyName;
  result.ascender = Math.round(font.ascender * scale);
  result.descender = Math.round(font.descender * scale);
  result.underlinePosition = Math.round((font.tables.post?.underlinePosition || 0) * scale);
  result.underlineThickness = Math.round((font.tables.post?.underlineThickness || 0) * scale);
  result.boundingBox = {
    yMin: Math.round(font.tables.head.yMin * scale),
    xMin: Math.round(font.tables.head.xMin * scale),
    yMax: Math.round(font.tables.head.yMax * scale),
    xMax: Math.round(font.tables.head.xMax * scale),
  };
  result.resolution = FACETYPE_SCALE_RESOLUTION;
  result.original_font_information = font.tables.name;
  result.cssFontWeight = String(Number.isFinite(weight)
    ? weight
    : (/bold|black|heavy|semibold|demibold/i.test(styleName) ? 700 : 400));
  result.cssFontStyle = /italic|oblique/i.test(styleName) ? 'italic' : 'normal';

  return { result, familyName, styleName };
}

function validateTypeface(data) {
  const arity = { m: 2, l: 2, q: 4, b: 6, z: 0 };
  let bad = 0;
  let contours = 0;

  if (!data || typeof data !== 'object' || !data.glyphs || data.resolution !== 1000) {
    throw new Error('Invalid typeface-json root structure');
  }

  for (const glyph of Object.values(data.glyphs)) {
    const tokens = String(glyph.o || '').trim().split(/\s+/).filter(Boolean);
    for (let i = 0; i < tokens.length;) {
      const command = tokens[i++];
      const count = arity[command];
      if (count === undefined) {
        bad++;
        break;
      }
      if (command === 'm') contours++;
      for (let n = 0; n < count; n++) {
        if (!Number.isFinite(Number(tokens[i++]))) {
          bad++;
          break;
        }
      }
    }
  }
  return { bad, contours, glyphs: Object.keys(data.glyphs).length };
}

function loadFont(inputFile) {
  const extension = path.extname(inputFile).toLowerCase();
  if (!['.ttf', '.otf'].includes(extension)) {
    throw new Error(`Unsupported font extension: ${extension || '(none)'}`);
  }
  const bytes = fs.readFileSync(inputFile);
  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return opentype.parse(arrayBuffer);
}

function diagnose(target) {
  console.log(`Platform: ${process.platform}`);
  console.log(`Plasticity user font directory: ${target}`);
  console.log(`Directory exists: ${fs.existsSync(target)}`);

  if (process.platform === 'win32') {
    const installRoot = 'C:\\Program Files\\Plasticity';
    const versions = fs.existsSync(installRoot)
      ? fs.readdirSync(installRoot).filter((name) => /^app-/i.test(name)).sort()
      : [];
    console.log(`Plasticity app directories: ${versions.length ? versions.join(', ') : '(not detected)'}`);
  }

  const installed = fs.existsSync(target)
    ? fs.readdirSync(target).filter((name) => name.endsWith('.typeface-json')).sort()
    : [];
  console.log(`Installed custom fonts: ${installed.length}`);
  for (const name of installed) console.log(`  - ${name}`);
}

function writeOutput(file, data, force) {
  if (fs.existsSync(file) && !force) {
    throw new Error(`Refusing to overwrite ${file}; use --force`);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data), 'utf8');
}

function run(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(usage());
    return;
  }
  if (options.diagnose) diagnose(options.target);
  if (options.fonts.length === 0) {
    if (options.diagnose) return;
    throw new Error(`No font files supplied.\n\n${usage()}`);
  }

  for (const inputFile of options.fonts) {
    if (!fs.existsSync(inputFile)) throw new Error(`Font not found: ${inputFile}`);
    const font = loadFont(inputFile);
    const { result, familyName, styleName } = convertFont(font);
    const validation = validateTypeface(result);
    if (validation.bad !== 0) throw new Error(`Validation failed for ${inputFile}`);

    const filename = `${readableFilename(familyName, styleName, inputFile)}.typeface-json`;
    const outputFile = path.join(options.output, filename);
    writeOutput(outputFile, result, options.force);
    console.log(`Converted: ${inputFile}`);
    console.log(`  -> ${outputFile}`);
    console.log(`  ${familyName} ${styleName}; glyphs=${validation.glyphs}; contours=${validation.contours}; bad=${validation.bad}`);

    if (options.install) {
      const targetFile = path.join(options.target, filename);
      writeOutput(targetFile, result, options.force);
      console.log(`  Installed: ${targetFile}`);
    }
  }

  if (options.install) {
    console.log('\nSave your work and fully restart Plasticity to reload custom fonts.');
  }
}

if (require.main === module) {
  try {
    run();
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = {
  DEFAULT_TARGET,
  convertFont,
  parseArgs,
  readableFilename,
  run,
  validateTypeface,
};
