# Flomo Importer for Obsidian

Import an unpacked flomo HTML export into your Obsidian vault as Markdown notes plus copied attachments.

## Features

- Imports one flomo HTML export folder at a time
- Creates `notes/` and `assets/` inside a target folder in your vault
- Converts each memo into a standalone Markdown note with frontmatter
- Copies image attachments and rewrites them as Obsidian wikilinks
- Remembers your last-used export path and target vault folder

## Usage

1. In Obsidian, enable the community plugin.
2. Run the command `Flomo Importer: Import flomo export`.
3. Select the unpacked flomo export directory on disk.
4. Choose the target folder in your vault.

The export folder should contain:

- one `*.html` file
- a `file/` directory with exported attachments

## Development

```bash
npm install
npm run build
```

Copy these files into your vault plugin folder:

- `manifest.json`
- `main.js`
- `styles.css`

## Notes

- This plugin is desktop-only because it reads files from the local filesystem.
- Current support covers unpacked flomo exports, which matches the conversion flow we already built locally.
