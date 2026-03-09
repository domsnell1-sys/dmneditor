import { Component, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DmnStateService } from './services/dmn-state.service';
import { DrdCanvasComponent } from './components/drd-canvas/drd-canvas.component';
import { DecisionTableComponent } from './components/decision-table/decision-table.component';
import { DmnDecision } from './models/dmn.models';
import { generateXml } from './services/dmn-parser.service';

@Component({
  selector: 'dmn-editor',
  standalone: true,
  imports: [CommonModule, DrdCanvasComponent, DecisionTableComponent],
  template: `
    <div class="editor-root">
      <!-- App Header -->
      <header class="app-header">
        <span class="app-logo">
          <span class="logo-icon">▭</span> DMN Editor
        </span>

        <ng-container *ngIf="!selectedDecision()">
          <button class="tab-btn" [class.tab-btn--active]="tab() === 'diagram'" (click)="tab.set('diagram')">Diagram</button>
          <button class="tab-btn" [class.tab-btn--active]="tab() === 'xml'"     (click)="tab.set('xml')">XML</button>
          <button *ngIf="tab() === 'xml'" class="btn-copy" (click)="copyXml()">Copy</button>
        </ng-container>
      </header>

      <!-- Body -->
      <main class="editor-body">
        <!-- Decision Table drilldown -->
        <dmn-decision-table
          *ngIf="selectedDecision() as dec"
          [decision]="dec"
          (back)="selectedDecision.set(null)">
        </dmn-decision-table>

        <!-- DRD Diagram -->
        <dmn-drd-canvas
          *ngIf="!selectedDecision() && tab() === 'diagram'"
          (openDecision)="openDecision($event)">
        </dmn-drd-canvas>

        <!-- XML view -->
        <div *ngIf="!selectedDecision() && tab() === 'xml'" class="xml-view">
          <pre class="xml-pre">{{ generatedXml() }}</pre>
        </div>
      </main>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100vh; }

    .editor-root {
      display: flex; flex-direction: column; height: 100vh;
      font-family: 'IBM Plex Sans', 'Segoe UI', sans-serif;
      background: #eef0f4;
    }

    /* Header */
    .app-header {
      display: flex; align-items: center;
      background: #1c2333;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      padding: 0 20px; height: 46px; flex-shrink: 0;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      gap: 0;
    }
    .app-logo {
      font-size: 14px; font-weight: 800; color: #fff;
      margin-right: 20px; letter-spacing: -0.01em;
    }
    .logo-icon { color: #f59e0b; margin-right: 6px; }

    .tab-btn {
      background: none; border: none; cursor: pointer;
      padding: 0 14px; height: 46px;
      font-family: inherit; font-size: 13px; font-weight: 400;
      color: #c9d1e0;
      border-bottom: 2px solid transparent;
      transition: all 0.15s;
    }
    .tab-btn:hover { color: #fff; }
    .tab-btn--active { color: #fff; font-weight: 700; border-bottom-color: #f59e0b; }

    .btn-copy {
      margin-left: 10px; padding: 4px 14px;
      background: rgba(255,255,255,0.1);
      border: 1px solid rgba(255,255,255,0.2);
      border-radius: 6px; cursor: pointer;
      font-family: inherit; font-size: 12px; color: #c9d1e0;
    }
    .btn-copy:hover { background: rgba(255,255,255,0.15); }

    /* Body */
    .editor-body { flex: 1; overflow: hidden; display: flex; flex-direction: column; }

    dmn-drd-canvas, dmn-decision-table { flex: 1; min-height: 0; }

    /* XML */
    .xml-view { flex: 1; overflow: auto; background: #1e1e2e; padding: 24px; }
    .xml-pre {
      font-family: 'IBM Plex Mono', monospace; font-size: 12px; line-height: 1.7;
      color: #cdd6f4; margin: 0; white-space: pre-wrap; word-break: break-all;
    }
  `],
})
export class DmnEditorComponent {
  constructor(private svc: DmnStateService) {}

  tab = signal<'diagram' | 'xml'>('diagram');
  selectedDecision = signal<DmnDecision | null>(null);

  generatedXml = computed(() => generateXml(this.svc.state()));

  openDecision(dec: DmnDecision) {
    // Always read the latest version from state
    const fresh = this.svc.state().decisions.find(d => d.id === dec.id) ?? dec;
    this.selectedDecision.set(fresh);
  }

  copyXml() {
    try { navigator.clipboard.writeText(this.generatedXml()); } catch {}
  }

  // Keep selectedDecision in sync when table edits occur
  constructor_sync = effect(() => {
    const current = this.selectedDecision();
    if (!current) return;
    const updated = this.svc.state().decisions.find(d => d.id === current.id);
    if (updated) this.selectedDecision.set(updated);
    else this.selectedDecision.set(null);
  });
}
