import { Injectable } from '@angular/core';
import JSZip from 'jszip';

export interface ZipModelFile {
  name: string;
  zipEntry: JSZip.JSZipObject;
}

export interface ZipResult {
  plyFiles: ZipModelFile[];
  stlFiles: ZipModelFile[];
}

const MODEL_EXTENSIONS: Record<string, keyof Pick<ZipResult, 'plyFiles' | 'stlFiles'>> = {
  '.ply': 'plyFiles',
  '.stl': 'stlFiles',
};

@Injectable({ providedIn: 'root' })
export class ZipLoaderService {
  async loadZip(url: string): Promise<ZipResult> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    const buffer = await response.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);

    const result: ZipResult = { plyFiles: [], stlFiles: [] };

    zip.forEach((relativePath, entry) => {
      if (entry.dir) return;
      const lower = relativePath.toLowerCase();
      for (const [ext, key] of Object.entries(MODEL_EXTENSIONS)) {
        if (lower.endsWith(ext)) {
          const name = relativePath.includes('/')
            ? relativePath.substring(relativePath.lastIndexOf('/') + 1)
            : relativePath;
          result[key].push({ name, zipEntry: entry });
          break;
        }
      }
    });

    return result;
  }

  async extractFile(entry: JSZip.JSZipObject): Promise<ArrayBuffer> {
    return entry.async('arraybuffer');
  }
}
