const fs = require('fs/promises');
const path = require('path');

class SnapshotRepository {
  constructor(dataRoot) {
    this.dataRoot = dataRoot;
    this.itr2Root = path.join(dataRoot, 'itr2');
    this.cache = new Map();
  }

  async readJson(filePath, fallback = null) {
    try {
      const stat = await fs.stat(filePath);
      const cached = this.cache.get(filePath);
      if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
        return cached.value;
      }

      const raw = await fs.readFile(filePath, 'utf8');
      const value = JSON.parse(raw);
      this.cache.set(filePath, { mtimeMs: stat.mtimeMs, size: stat.size, value });
      return value;
    } catch (error) {
      if (error.code === 'ENOENT') return fallback;
      throw new Error(`Unable to read JSON file ${filePath}: ${error.message}`);
    }
  }

  async getBaseRows() {
    const rows = await this.readJson(path.join(this.dataRoot, 'base.json'), []);
    if (!Array.isArray(rows)) {
      throw new Error('base.json must contain a JSON array.');
    }
    return rows;
  }

  resolveSnapshotDirectory(slug) {
    if (!/^[a-zA-Z0-9_-]+$/.test(slug)) {
      throw new Error('Invalid snapshot slug.');
    }
    const directory = path.resolve(this.itr2Root, slug);
    if (!directory.startsWith(path.resolve(this.itr2Root) + path.sep)) {
      throw new Error('Invalid snapshot path.');
    }
    return directory;
  }

  async getSnapshotFiles(slug) {
    const directory = this.resolveSnapshotDirectory(slug);
    const names = [
      'index.json',
      'conversations.json',
      'message.json',
      'message.contents.json',
      'messageContentsMap.json',
      'qNa.json',
      'datewiseMessages.json'
    ];

    const entries = await Promise.all(names.map(async name => [
      name.replace('.json', ''),
      await this.readJson(path.join(directory, name), null)
    ]));

    return Object.fromEntries(entries);
  }

  async getProcessedSnapshotSlugs() {
    try {
      const entries = await fs.readdir(this.itr2Root, { withFileTypes: true });
      return entries.filter(entry => entry.isDirectory()).map(entry => entry.name);
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  }
}

module.exports = { SnapshotRepository };
