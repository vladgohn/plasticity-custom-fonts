# Agent instructions

This repository converts user-owned TTF/OTF fonts into the Three.js
`typeface-json` representation accepted by Plasticity and installs them into
Plasticity's per-user font directory.

When a user asks you to install fonts into Plasticity:

1. Read `README.md` and `docs/technical-notes.md`.
2. Never copy or commit the original font files into this repository. Treat
   them as potentially licensed assets.
3. Run `npm install` if `node_modules` is missing.
4. Diagnose the installation with `npm run diagnose`.
5. Run:

   `node src/cli.js --install --force "FULL_PATH_TO_FONT" [...]`

6. Confirm that every generated file reports `bad=0` and that it exists in
   the displayed Plasticity user font directory.
7. If Plasticity is open, do not terminate it when an unsaved document may be
   present. Tell the user to save and fully restart Plasticity.

Do not modify the bundled fonts under `Program Files`. Plasticity updates can
replace that directory. The supported method in this repository uses the
per-user directory, normally `~/.plasticity/fonts`.

This workflow was physically verified on Windows with Plasticity 26.1.3.
Future releases may change internal behavior, so diagnose before changing any
paths or formats.
