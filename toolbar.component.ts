import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToolMode } from '../../models/dmn.models';

export interface ToolDef {
  icon: string;
  label: string;
  key: ToolMode;
  title: string;
  danger?: boolean;
  separator?: boolean;
}

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside class="toolbar">
      <ng-container *ngFor="let t of tools">
        <div *ngIf="t.separator" class="sep"></div>
        <button *ngIf="!t.separator"
          [title]="t.title"
          [class.active]="activeTool === t.key"
          [class.danger]="t.danger"
          (click)="toolSelected.emit(t.key)">
          <span class="icon">{{ t.icon }}</span>
          <span class="label">{{ t.label }}</span>
        </button>
      </ng-container>

      <div class="spacer"></div>

      <button title="Zoom in"  (click)="zoom.emit(1.2)">
        <span class="icon">+</span><span class="label">Zoom +</span>
      </button>
      <button title="Zoom out" (click)="zoom.emit(0.8)">
        <span class="icon">−</span><span class="label">Zoom −</span>
      </button>
      <button title="Reset view" (click)="reset.emit()">
        <span class="icon">⌂</span><span class="label">Reset</span>
      </button>
    </aside>
  `,
  styles: [`
    .toolbar {
      width: 68px; display: flex; flex-direction: column; align-items: center;
      padding: 12px 6px; gap: 2px;
      background: #1c2333;
      box-shadow: 2px 0 8px rgba(0,0,0,.25);
      z-index: 10; flex-shrink: 0;
    }
    button {
      display: flex; flex-direction: column; align-items: center; gap: 3px;
      background: transparent; border: 1px solid transparent;
      border-radius: 8px; padding: 8px 6px; cursor: pointer;
      color: #c9d1e0; transition: all .12s;
      min-width: 56px; font-family: inherit; width: 100%;
    }
    button:hover { background: rgba(255,255,255,.08); }
    button.active { background: #2563eb; border-color: rgba(255,255,255,.25); color: #fff; }
    button.danger { color: #f87171; }
    button.danger.active { background: #dc2626; color: #fff; }
    .icon  { font-size: 18px; line-height: 1; }
    .label { font-size: 10px; font-weight: 600; letter-spacing: .02em; white-space: nowrap; }
    .sep   { width: 80%; height: 1px; background: rgba(255,255,255,.1); margin: 6px 0; }
    .spacer { flex: 1; }
  `]
})
export class ToolbarComponent {
  @Input() activeTool: ToolMode = 'select';
  @Output() toolSelected = new EventEmitter<ToolMode>();
  @Output() zoom  = new EventEmitter<number>();
  @Output() reset = new EventEmitter<void>();

  tools: ToolDef[] = [
    { icon: '↖', label: 'Select',   key: 'select',      title: 'Select & drag · double-click to rename · click decision to open table' },
    { icon: '',  label: '',          key: 'select',      title: '', separator: true } as any,
    { icon: '◯', label: 'Input',    key: 'addInput',    title: 'Click canvas to place an Input Data node' },
    { icon: '▭', label: 'Decision', key: 'addDecision', title: 'Click canvas to place a Decision node' },
    { icon: '',  label: '',          key: 'select',      title: '', separator: true } as any,
    { icon: '⤳', label: 'Connect',  key: 'connect',     title: 'Click source node, then target Decision' },
    { icon: '',  label: '',          key: 'select',      title: '', separator: true } as any,
    { icon: '✕', label: 'Delete',   key: 'delete',      title: 'Click a node or arrow to delete', danger: true },
  ];
}
