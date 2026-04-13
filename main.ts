import { App, Modal, Notice, Plugin, PluginSettingTab, Setting, normalizePath } from "obsidian";
import { promises as fs } from "fs";
import * as path from "path";

interface FlomoImporterSettings {
  defaultExportDir: string;
  defaultTargetFolder: string;
}

interface Memo {
  createdAt: Date;
  tags: string[];
  body: string;
  attachments: string[];
}

const DEFAULT_SETTINGS: FlomoImporterSettings = {
  defaultExportDir: "",
  defaultTargetFolder: "flomo",
};

const INVALID_FILENAME_CHARS = /[<>:"/\\|?*]/g;

export default class FlomoImporterPlugin extends Plugin {
  settings: FlomoImporterSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addCommand({
      id: "import-flomo-export",
      name: "Import flomo export",
      callback: () => {
        new FlomoImportModal(this.app, this).open();
      },
    });

    this.addSettingTab(new FlomoImporterSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  async importExport(exportDirInput: string, targetFolderInput: string): Promise<{ memoCount: number; attachmentCount: number }> {
    const exportDir = path.resolve(exportDirInput.trim());
    const targetFolder = normalizePath(targetFolderInput.trim() || DEFAULT_SETTINGS.defaultTargetFolder);

    const htmlPath = await this.findHtmlExport(exportDir);
    const htmlContent = await fs.readFile(htmlPath, "utf8");
    const memos = parseFlomoHtml(htmlContent);

    if (memos.length === 0) {
      throw new Error("No memos were found in the selected HTML export.");
    }

    const notesFolder = normalizePath(`${targetFolder}/notes`);
    const assetsFolder = normalizePath(`${targetFolder}/assets`);
    await ensureVaultFolder(this.app, notesFolder);
    await ensureVaultFolder(this.app, assetsFolder);

    const copiedAssets = new Set<string>();

    for (const memo of memos) {
      const notePath = normalizePath(`${notesFolder}/${sanitizeFilename(formatTimestampForFilename(memo.createdAt))}.md`);
      const attachmentLinks: string[] = [];

      for (const attachment of memo.attachments) {
        const sourcePath = path.join(exportDir, ...attachment.split("/"));
        const assetVaultPath = normalizePath(`${assetsFolder}/${attachment.replace(/\\/g, "/")}`);
        await ensureVaultFolder(this.app, path.posix.dirname(assetVaultPath));
        const buffer = await fs.readFile(sourcePath);
        await this.app.vault.adapter.writeBinary(assetVaultPath, toArrayBuffer(buffer));
        copiedAssets.add(assetVaultPath);
        attachmentLinks.push(`![[${assetVaultPath}]]`);
      }

      await this.app.vault.adapter.write(notePath, buildMarkdown(memo, attachmentLinks));
    }

    return {
      memoCount: memos.length,
      attachmentCount: copiedAssets.size,
    };
  }

  private async findHtmlExport(exportDir: string): Promise<string> {
    const entries = await fs.readdir(exportDir, { withFileTypes: true });
    const htmlEntry = entries.find((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".html"));
    if (!htmlEntry) {
      throw new Error("No flomo HTML export was found in that folder.");
    }
    return path.join(exportDir, htmlEntry.name);
  }
}

class FlomoImportModal extends Modal {
  private exportDir: string;
  private targetFolder: string;
  private isRunning = false;

  constructor(app: App, private readonly plugin: FlomoImporterPlugin) {
    super(app);
    this.exportDir = plugin.settings.defaultExportDir;
    this.targetFolder = plugin.settings.defaultTargetFolder;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: "Import flomo export" });
    contentEl.createEl("p", {
      text: "Point the plugin to an unpacked flomo export folder that contains the HTML file and the file/ attachment directory.",
    });

    new Setting(contentEl)
      .setName("flomo export folder")
      .setDesc("Absolute path to the unpacked export directory.")
      .addText((text) =>
        text
          .setPlaceholder("C:\\path\\to\\flomo-export")
          .setValue(this.exportDir)
          .onChange((value) => {
            this.exportDir = value;
          }),
      );

    new Setting(contentEl)
      .setName("Target folder in vault")
      .setDesc("The plugin will create notes/ and assets/ inside this vault folder.")
      .addText((text) =>
        text
          .setPlaceholder("flomo")
          .setValue(this.targetFolder)
          .onChange((value) => {
            this.targetFolder = value;
          }),
      );

    new Setting(contentEl).addButton((button) => {
      button.setButtonText("Import").setCta().onClick(async () => {
        if (this.isRunning) {
          return;
        }

        this.isRunning = true;
        button.setDisabled(true);

        try {
          this.plugin.settings.defaultExportDir = this.exportDir.trim();
          this.plugin.settings.defaultTargetFolder = this.targetFolder.trim() || DEFAULT_SETTINGS.defaultTargetFolder;
          await this.plugin.saveSettings();

          const result = await this.plugin.importExport(this.exportDir, this.targetFolder);
          new Notice(`Imported ${result.memoCount} memos and ${result.attachmentCount} attachments into ${this.plugin.settings.defaultTargetFolder}.`, 8000);
          this.close();
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unknown error";
          new Notice(`flomo import failed: ${message}`, 10000);
        } finally {
          this.isRunning = false;
          button.setDisabled(false);
        }
      });
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

class FlomoImporterSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: FlomoImporterPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Flomo Importer" });

    new Setting(containerEl)
      .setName("Default export folder")
      .setDesc("Absolute path to the unpacked flomo export directory used to prefill the import modal.")
      .addText((text) =>
        text.setValue(this.plugin.settings.defaultExportDir).onChange(async (value) => {
          this.plugin.settings.defaultExportDir = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Default target folder")
      .setDesc("The plugin will create notes/ and assets/ inside this vault folder.")
      .addText((text) =>
        text.setValue(this.plugin.settings.defaultTargetFolder).onChange(async (value) => {
          this.plugin.settings.defaultTargetFolder = value || DEFAULT_SETTINGS.defaultTargetFolder;
          await this.plugin.saveSettings();
        }),
      );
  }
}

function parseFlomoHtml(html: string): Memo[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const memos: Memo[] = [];

  for (const memoEl of Array.from(doc.querySelectorAll("div.memo"))) {
    const timeText = memoEl.querySelector("div.time")?.textContent?.trim();
    const contentEl = memoEl.querySelector("div.content");
    const filesEl = memoEl.querySelector("div.files");
    if (!timeText || !contentEl || !filesEl) {
      continue;
    }

    const createdAt = new Date(timeText.replace(" ", "T"));
    const paragraphs = Array.from(contentEl.querySelectorAll("p"))
      .map((p) => p.textContent?.trim() ?? "")
      .filter(Boolean);
    const body = paragraphs.join("\n\n");
    const tags = extractTags(paragraphs);
    const attachments = Array.from(filesEl.querySelectorAll("img"))
      .map((img) => img.getAttribute("src")?.trim() ?? "")
      .filter(Boolean);

    memos.push({
      createdAt,
      tags,
      body,
      attachments,
    });
  }

  return memos;
}

function extractTags(paragraphs: string[]): string[] {
  const tags = new Set<string>();
  for (const paragraph of paragraphs) {
    const matches = paragraph.matchAll(/#([^\s#]+)/g);
    for (const match of matches) {
      const tag = match[1]?.trim();
      if (tag) {
        tags.add(tag.replace(/\s+/g, "-"));
      }
    }
  }
  return Array.from(tags);
}

function buildMarkdown(memo: Memo, attachmentLinks: string[]): string {
  const lines = [
    "---",
    `title: "${formatTimestampForFilename(memo.createdAt)}"`,
    `created: ${formatTimestampForMatter(memo.createdAt)}`,
    "source: flomo",
  ];

  if (memo.tags.length > 0) {
    lines.push("tags:");
    for (const tag of memo.tags) {
      lines.push(`  - ${tag}`);
    }
  }

  lines.push("---", "", memo.body);

  if (attachmentLinks.length > 0) {
    lines.push("", "## Attachments", ...attachmentLinks);
  }

  lines.push("");
  return lines.join("\n");
}

function formatTimestampForFilename(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hour = `${date.getHours()}`.padStart(2, "0");
  const minute = `${date.getMinutes()}`.padStart(2, "0");
  const second = `${date.getSeconds()}`.padStart(2, "0");
  return `${year}-${month}-${day} ${hour}-${minute}-${second}`;
}

function formatTimestampForMatter(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hour = `${date.getHours()}`.padStart(2, "0");
  const minute = `${date.getMinutes()}`.padStart(2, "0");
  const second = `${date.getSeconds()}`.padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

function sanitizeFilename(name: string): string {
  return name.replace(INVALID_FILENAME_CHARS, "_").trim().replace(/\.+$/, "") || "untitled";
}

async function ensureVaultFolder(app: App, folderPath: string): Promise<void> {
  const normalized = normalizePath(folderPath);
  if (!normalized || normalized === ".") {
    return;
  }

  const parts = normalized.split("/");
  let current = "";
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    if (!(await app.vault.adapter.exists(current))) {
      await app.vault.createFolder(current);
    }
  }
}

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  const view = new Uint8Array(buffer);
  return view.slice().buffer;
}
