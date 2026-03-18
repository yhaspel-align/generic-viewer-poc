import { Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { ZipLoaderService, ZipModelFile, ZipResult } from '../zip-loader.service';

const VIEWER_BASE_URL = 'viewer/index.html';

const SAMPLE_FILES = [
  { label: 'Sample STL', path: 'assets/1000070759_shell_lockedocclusion_ul.stl' },
  { label: 'Sample PLY', path: 'assets/1000070759_shell_lockedocclusion_ul.ply' },
];

const SAMPLE_ZIP_URL = 'http://localhost:4499/assets/OrthoCAD_Export_1000072658.zip';

@Component({
  selector: 'app-viewer-container',
  imports: [FormsModule],
  templateUrl: './viewer-container.component.html',
  styleUrl: './viewer-container.component.scss',
})
export class ViewerContainerComponent implements OnInit, OnDestroy {
  @ViewChild('viewerFrame', { static: true }) viewerFrame!: ElementRef<HTMLIFrameElement>;

  modelUrl = '';
  viewerSrc: SafeResourceUrl;
  sampleFiles = SAMPLE_FILES;
  sampleZipUrl = SAMPLE_ZIP_URL;
  uploadedFileName = '';
  isLoading = false;
  zipModelChoices: ZipModelFile[] = [];

  private viewerReady = false;
  private pendingAction: (() => void) | null = null;
  private messageHandler = this.onMessage.bind(this);

  constructor(
    private sanitizer: DomSanitizer,
    private zone: NgZone,
    private zipLoader: ZipLoaderService,
  ) {
    this.viewerSrc = this.sanitizer.bypassSecurityTrustResourceUrl(VIEWER_BASE_URL);
  }

  ngOnInit(): void {
    window.addEventListener('message', this.messageHandler);
  }

  ngOnDestroy(): void {
    window.removeEventListener('message', this.messageHandler);
  }

  loadFromUrl(): void {
    const url = this.modelUrl.trim();
    if (!url) return;
    this.uploadedFileName = '';
    this.zipModelChoices = [];

    if (url.toLowerCase().endsWith('.zip')) {
      this.loadZipFromUrl(url);
    } else {
      this.sendToViewer({ type: 'loadUrl', url });
    }
  }

  loadSampleZipUrl(): void {
    this.modelUrl = this.sampleZipUrl;
  }

  loadSample(samplePath: string): void {
    const absoluteUrl = `${window.location.origin}/${samplePath}`;
    this.modelUrl = '';
    this.uploadedFileName = '';
    this.zipModelChoices = [];
    this.sendToViewer({ type: 'loadUrl', url: absoluteUrl });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    this.uploadedFileName = file.name;
    this.modelUrl = '';
    this.zipModelChoices = [];

    const reader = new FileReader();
    reader.onload = () => {
      this.sendToViewer(
        { type: 'loadFile', name: file.name, data: reader.result as ArrayBuffer },
        [reader.result as ArrayBuffer],
      );
    };
    reader.readAsArrayBuffer(file);

    input.value = '';
  }

  async selectZipModel(file: ZipModelFile): Promise<void> {
    this.zipModelChoices = [];
    this.isLoading = true;
    try {
      const buffer = await this.zipLoader.extractFile(file.zipEntry);
      this.sendToViewer(
        { type: 'loadFile', name: file.name, data: buffer },
        [buffer],
      );
    } catch (err: any) {
      console.error('Failed to extract model from ZIP:', err);
      this.isLoading = false;
    }
  }

  private async loadZipFromUrl(url: string): Promise<void> {
    this.isLoading = true;
    try {
      const result: ZipResult = await this.zipLoader.loadZip(url);
      const hasPly = result.plyFiles.length > 0;
      const hasStl = result.stlFiles.length > 0;

      if (!hasPly && !hasStl) {
        console.error('ZIP contains no PLY or STL files');
        this.isLoading = false;
        return;
      }

      if (hasPly && hasStl) {
        this.isLoading = false;
        this.zipModelChoices = [...result.stlFiles, ...result.plyFiles];
        return;
      }

      const file = hasPly ? result.plyFiles[0] : result.stlFiles[0];
      const buffer = await this.zipLoader.extractFile(file.zipEntry);
      this.sendToViewer(
        { type: 'loadFile', name: file.name, data: buffer },
        [buffer],
      );
    } catch (err: any) {
      console.error('Failed to load ZIP:', err);
      this.isLoading = false;
    }
  }

  private sendToViewer(message: object, transfer?: Transferable[]): void {
    const send = () => {
      const iframe = this.viewerFrame.nativeElement;
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage(message, '*', transfer || []);
      }
    };

    if (this.viewerReady) {
      send();
    } else {
      this.pendingAction = send;
    }
  }

  private onMessage(event: MessageEvent): void {
    if (!event.data || event.data.source !== 'viewer') return;

    this.zone.run(() => {
      switch (event.data.type) {
        case 'ready':
          this.viewerReady = true;
          if (this.pendingAction) {
            this.pendingAction();
            this.pendingAction = null;
          }
          break;
        case 'loaded':
          this.isLoading = false;
          break;
        case 'error':
          this.isLoading = false;
          break;
      }
    });
  }
}
