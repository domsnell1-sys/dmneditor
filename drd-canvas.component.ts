import {
  Component, OnInit, OnDestroy, ElementRef, ViewChild,
  HostListener, signal, computed, effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DmnStateService, getCenter, getEdgePorts, uid } from '../../services/dmn-state.service';
import { DmnDecision, DmnInputData, DmnEdge, Tool, NODE_W, NODE_H, HP_COLORS } from '../../models/dmn.models';
import { RenameModalComponent } from '../rename-modal/rename-modal.component';

interface Point { x: number; y: number; }

@Component({
  selector: 'dmn-drd-canvas',
  standalone: true,
  imports: [CommonModule, RenameModalComponent],
  template: `
    <div class="canvas-root">
      <!-- Toolbar -->
      <div class="toolbar">
        <button *ngFor="let t of tools"
          class="t-btn"
          [class.t-btn--active]="activeTool === t.key"
          [class.t-btn--danger]="t.danger"
          [title]="t.title"
          (click)="selectTool(t.key)">
          <span class="t-icon">{{ t.icon }}</span>
          <span class="t-label">{{ t.label }}</span>
        </button>
        <div class="t-sep"></div>
        <button class="t-btn" title="Zoom in"  (click)="zoomBy(1.2)"><span class="t-icon">+</span><span class="t-label">Zoom +</span></button>
        <button class="t-btn" title="Zoom out" (click)="zoomBy(0.8)"><span class="t-icon">−</span><span class="t-label">Zoom −</span></button>
        <button class="t-btn" title="Reset view" (click)="resetView()"><span class="t-icon">⌂</span><span class="t-label">Reset</span></button>
      </div>

      <!-- Canvas area -->
      <div class="canvas-area">
        <!-- Status bar -->
        <div class="status-bar" [class]="'status-' + activeTool">
          {{ statusText }}
          <span class="zoom-label">{{ zoomPct }}%</span>
        </div>

        <!-- SVG -->
        <svg #svgEl class="drd-svg"
          [style.cursor]="canvasCursor"
          (mousedown)="onSvgMouseDown($event)"
          (mousemove)="onSvgMouseMove($event)"
          (mouseup)="onSvgMouseUp()"
          (mouseleave)="onSvgMouseUp()"
          (wheel)="onWheel($event)"
          tabindex="0"
          (keydown.escape)="resetTool()">

          <defs>
            <pattern id="dotgrid" [attr.width]="20*zoom" [attr.height]="20*zoom"
              patternUnits="userSpaceOnUse"
              [attr.patternTransform]="'translate(' + (pan.x % (20*zoom)) + ',' + (pan.y % (20*zoom)) + ')'">
              <circle cx="1" cy="1" r="0.8" fill="#c4cdd8"/>
            </pattern>
            <marker id="arr" markerWidth="9" markerHeight="9" refX="8" refY="3" orient="auto">
              <path d="M0,0 L0,6 L9,3 z" fill="#8090a8"/>
            </marker>
            <marker id="arr-del" markerWidth="9" markerHeight="9" refX="8" refY="3" orient="auto">
              <path d="M0,0 L0,6 L9,3 z" fill="#dc2626"/>
            </marker>
            <marker id="arr-pend" markerWidth="9" markerHeight="9" refX="8" refY="3" orient="auto">
              <path d="M0,0 L0,6 L9,3 z" fill="#f59e0b"/>
            </marker>
            <filter id="sh" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.10"/>
            </filter>
            <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#f59e0b" flood-opacity="0.5"/>
            </filter>
          </defs>

          <!-- Background -->
          <rect width="100%" height="100%" fill="url(#dotgrid)"/>

          <g [attr.transform]="'translate(' + pan.x + ',' + pan.y + ') scale(' + zoom + ')'">

            <!-- Edges -->
            <g *ngFor="let edge of state().edges">
              <ng-container *ngIf="nodeById(edge.fromId) as src">
                <ng-container *ngIf="nodeById(edge.toId) as tgt">
                  <ng-container *ngIf="calcEdge(src, tgt) as ep">
                    <path
                      [attr.d]="'M' + ep.sx + ',' + ep.sy + ' Q' + ((ep.sx+ep.tx)/2) + ',' + ep.sy + ' ' + ep.tx + ',' + ep.ty"
                      fill="none" stroke="transparent" stroke-width="14"
                      style="pointer-events:all; cursor:pointer"
                      (mouseenter)="hovEdge = edge.id"
                      (mouseleave)="hovEdge = null"
                      (click)="onEdgeClick($event, edge)"/>
                    <path
                      [attr.d]="'M' + ep.sx + ',' + ep.sy + ' Q' + ((ep.sx+ep.tx)/2) + ',' + ep.sy + ' ' + ep.tx + ',' + ep.ty"
                      fill="none"
                      [attr.stroke]="hovEdge === edge.id && activeTool === 'delete' ? '#dc2626' : hovEdge === edge.id ? '#1a56db' : '#8090a8'"
                      [attr.stroke-width]="hovEdge === edge.id ? 2.5 : 1.5"
                      [attr.stroke-dasharray]="hovEdge === edge.id && activeTool === 'delete' ? '5,3' : 'none'"
                      [attr.marker-end]="hovEdge === edge.id && activeTool === 'delete' ? 'url(#arr-del)' : 'url(#arr)'"
                      style="pointer-events:none"/>
                    <!-- Delete badge -->
                    <ng-container *ngIf="hovEdge === edge.id && activeTool === 'delete'">
                      <circle [attr.cx]="(ep.sx+ep.tx)/2" [attr.cy]="(ep.sy+ep.ty)/2"
                        r="10" fill="#dc2626" stroke="#fff" stroke-width="2" style="pointer-events:none"/>
                      <text [attr.x]="(ep.sx+ep.tx)/2" [attr.y]="(ep.sy+ep.ty)/2+4"
                        text-anchor="middle" font-size="12" fill="#fff" font-weight="700" style="pointer-events:none">✕</text>
                    </ng-container>
                  </ng-container>
                </ng-container>
              </ng-container>
            </g>

            <!-- Pending connection line -->
            <ng-container *ngIf="connectSrc">
              <ng-container *ngIf="nodeById(connectSrc) as src">
                <line
                  [attr.x1]="getCenter(src).x" [attr.y1]="getCenter(src).y"
                  [attr.x2]="mouse.x" [attr.y2]="mouse.y"
                  stroke="#f59e0b" stroke-width="2" stroke-dasharray="6,3"
                  marker-end="url(#arr-pend)" style="pointer-events:none"/>
              </ng-container>
            </ng-container>

            <!-- Input Data nodes -->
            <g *ngFor="let node of state().inputData"
              style="pointer-events:all; cursor:pointer"
              (mousedown)="onNodeMouseDown($event, node.id)"
              (click)="onNodeClick($event, node.id)"
              (dblclick)="onNodeDblClick($event, node.id, node.name)">

              <!-- Glow ring when selected as connect source -->
              <rect *ngIf="connectSrc === node.id"
                [attr.x]="node.x - 3" [attr.y]="node.y - 3"
                [attr.width]="node.w + 6" [attr.height]="node.h + 6"
                [attr.rx]="node.h / 2 + 3" [attr.ry]="node.h / 2 + 3"
                fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="4,2"
                filter="url(#glow)" style="pointer-events:none"/>

              <rect [attr.x]="node.x" [attr.y]="node.y"
                [attr.width]="node.w" [attr.height]="node.h"
                [attr.rx]="node.h / 2" [attr.ry]="node.h / 2"
                [attr.fill]="activeTool === 'delete' ? '#fff5f5' : '#fff'"
                [attr.stroke]="nodeStroke(node.id)"
                [attr.stroke-width]="connectSrc === node.id ? 2.5 : 1.5"
                filter="url(#sh)" style="pointer-events:none"/>
              <text [attr.x]="node.x + node.w / 2" [attr.y]="node.y + node.h / 2 + 4"
                text-anchor="middle" font-size="11"
                [attr.fill]="activeTool === 'delete' ? '#dc2626' : '#101828'"
                font-weight="500" style="pointer-events:none; font-family:'IBM Plex Sans',sans-serif">
                {{ node.name }}
              </text>
            </g>

            <!-- Decision nodes -->
            <g *ngFor="let node of state().decisions"
              style="pointer-events:all; cursor:pointer"
              (mousedown)="onNodeMouseDown($event, node.id)"
              (click)="onNodeClick($event, node.id)"
              (dblclick)="onNodeDblClick($event, node.id, node.name)">

              <!-- Glow rings -->
              <rect *ngIf="connectSrc === node.id"
                [attr.x]="node.x - 3" [attr.y]="node.y - 3"
                [attr.width]="node.w + 6" [attr.height]="node.h + 6"
                rx="6" ry="6" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="4,2"
                filter="url(#glow)" style="pointer-events:none"/>
              <rect *ngIf="connectSrc && connectSrc !== node.id && hovNode === node.id"
                [attr.x]="node.x - 4" [attr.y]="node.y - 4"
                [attr.width]="node.w + 8" [attr.height]="node.h + 8"
                rx="7" ry="7" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="5,3"
                filter="url(#glow)" style="pointer-events:none"/>

              <!-- Body -->
              <rect [attr.x]="node.x" [attr.y]="node.y"
                [attr.width]="node.w" [attr.height]="node.h" rx="4" ry="4"
                [attr.fill]="activeTool === 'delete' ? '#fff5f5' : '#fff'"
                [attr.stroke]="nodeStroke(node.id)"
                [attr.stroke-width]="connectSrc === node.id || (connectSrc && hovNode === node.id) ? 2.5 : 1.5"
                filter="url(#sh)" style="pointer-events:none"/>
              <!-- Blue header strip -->
              <rect [attr.x]="node.x" [attr.y]="node.y"
                [attr.width]="30" [attr.height]="node.h" rx="4" ry="4"
                [attr.fill]="activeTool === 'delete' ? '#dc2626' : '#1a56db'" style="pointer-events:none"/>
              <rect [attr.x]="node.x + 22" [attr.y]="node.y"
                [attr.width]="8" [attr.height]="node.h"
                [attr.fill]="activeTool === 'delete' ? '#dc2626' : '#1a56db'" style="pointer-events:none"/>
              <!-- Grid icon dots -->
              <rect *ngFor="let dot of decisionDots(node)"
                [attr.x]="dot.x" [attr.y]="dot.y" width="5" height="5" rx="1"
                [attr.fill]="dot.light ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.8)'"
                style="pointer-events:none"/>
              <!-- Name -->
              <text [attr.x]="node.x + node.w / 2 + 8" [attr.y]="node.y + node.h / 2 + 1"
                text-anchor="middle" font-size="13" font-weight="700"
                [attr.fill]="activeTool === 'delete' ? '#dc2626' : '#101828'"
                style="pointer-events:none; font-family:'IBM Plex Sans',sans-serif">
                {{ node.name }}
              </text>
              <!-- Hit policy / rule count badge -->
              <text *ngIf="node.table"
                [attr.x]="node.x + node.w - 5" [attr.y]="node.y + node.h - 5"
                text-anchor="end" font-size="9" font-family="monospace" fill="#98a2b3"
                style="pointer-events:none">
                {{ node.table.hitPolicy }} · {{ node.table.rules.length }}r
              </text>
              <!-- Open hint -->
              <text *ngIf="activeTool === 'select'"
                [attr.x]="node.x + node.w / 2 + 8" [attr.y]="node.y + node.h - 8"
                text-anchor="middle" font-size="8" fill="#98a2b3"
                style="pointer-events:none; font-family:'IBM Plex Sans',sans-serif">
                click to open table
              </text>
            </g>

          </g>
        </svg>

        <!-- Legend -->
        <div class="legend">
          <div><strong>Inputs:</strong> {{ state().inputData.length }} &nbsp;
               <strong>Decisions:</strong> {{ state().decisions.length }}</div>
          <div><strong>Connections:</strong> {{ state().edges.length }}</div>
        </div>
      </div>
    </div>

    <!-- Rename modal -->
    <dmn-rename-modal *ngIf="renamingId"
      [nodeName]="renamingName"
      (confirm)="onRenameConfirm($event)"
      (cancel)="renamingId = null">
    </dmn-rename-modal>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; }
    .canvas-root { display: flex; height: 100%; overflow: hidden; }

    /* Toolbar */
    .toolbar {
      width: 68px; background: #1c2333;
      display: flex; flex-direction: column; align-items: center;
      padding: 12px 6px; gap: 2px;
      box-shadow: 2px 0 8px rgba(0,0,0,0.25); z-index: 10; flex-shrink: 0;
    }
    .t-btn {
      display: flex; flex-direction: column; align-items: center; gap: 3px;
      background: transparent; border: 1px solid transparent;
      border-radius: 8px; padding: 8px 6px; cursor: pointer;
      color: #c9d1e0; transition: all 0.12s; min-width: 56px; font-family: inherit;
    }
    .t-btn:hover { background: rgba(255,255,255,0.08); }
    .t-btn--active { background: #2563eb; border-color: rgba(255,255,255,0.25); color: #fff; }
    .t-btn--danger { color: #f87171; }
    .t-btn--danger.t-btn--active { background: #991b1b; }
    .t-icon { font-size: 18px; line-height: 1; }
    .t-label { font-size: 10px; font-weight: 600; letter-spacing: 0.02em; white-space: nowrap; }
    .t-sep { width: 80%; height: 1px; background: rgba(255,255,255,0.1); margin: 6px 0; }

    /* Canvas */
    .canvas-area { flex: 1; position: relative; overflow: hidden; }
    .drd-svg { position: absolute; inset: 0; top: 33px; width: 100%; height: calc(100% - 33px); display: block; outline: none; }

    /* Status bar */
    .status-bar {
      position: absolute; top: 0; left: 0; right: 0; height: 33px; z-index: 5;
      background: rgba(255,255,255,0.93); backdrop-filter: blur(4px);
      border-bottom: 1px solid #d0d5dd;
      padding: 0 16px; font-size: 12px; color: #475467;
      display: flex; align-items: center; gap: 8px;
    }
    .zoom-label { margin-left: auto; font-size: 11px; color: #98a2b3; }

    /* Legend */
    .legend {
      position: absolute; bottom: 14px; right: 14px;
      background: rgba(255,255,255,0.93); backdrop-filter: blur(4px);
      border-radius: 8px; padding: 8px 14px;
      border: 1px solid #d0d5dd;
      font-size: 11px; color: #475467; line-height: 1.8;
    }
  `],
})
export class DrdCanvasComponent implements OnInit, OnDestroy {
  @ViewChild('svgEl', { static: true }) svgEl!: ElementRef<SVGSVGElement>;

  // injected
  constructor(public svc: DmnStateService) {}

  // view state
  zoom = 0.9;
  pan: Point = { x: 60, y: 60 };
  activeTool: Tool = 'select';
  connectSrc: string | null = null;
  hovEdge: string | null = null;
  hovNode: string | null = null;
  mouse: Point = { x: 0, y: 0 };
  renamingId: string | null = null;
  renamingName = '';

  // drag state
  private draggingId: string | null = null;
  private lastMouse: Point | null = null;
  private panDragging = false;

  // expose state signal
  state = this.svc.state;

  readonly tools = [
    { key: 'select'      as Tool, icon: '↖', label: 'Select',   title: 'Drag nodes · double-click rename · click decision to open table', danger: false },
    { key: 'addInput'    as Tool, icon: '◯', label: 'Input',    title: 'Click canvas to place an Input Data node', danger: false },
    { key: 'addDecision' as Tool, icon: '▭', label: 'Decision', title: 'Click canvas to place a Decision node', danger: false },
    { key: 'connect'     as Tool, icon: '⤳', label: 'Connect',  title: 'Click source, then click target Decision', danger: false },
    { key: 'delete'      as Tool, icon: '✕', label: 'Delete',   title: 'Click a node or arrow to delete it', danger: true },
  ];

  readonly statusMessages: Record<Tool, string> = {
    select:      '↖ Select · drag to move · double-click to rename · click decision to open table',
    addInput:    '◯ Click canvas to place an Input Data node',
    addDecision: '▭ Click canvas to place a Decision node',
    connect:     '', // set dynamically
    delete:      '✕ Click a node or arrow to delete it',
  };

  get statusText(): string {
    if (this.activeTool === 'connect') {
      return this.connectSrc
        ? '⤳ Now click a Decision to connect to it  ·  Esc to cancel'
        : '⤳ Click the source node (input or decision)';
    }
    return this.statusMessages[this.activeTool];
  }

  get zoomPct() { return Math.round(this.zoom * 100); }

  get canvasCursor(): string {
    const map: Record<Tool, string> = {
      select: this.panDragging ? 'grabbing' : 'default',
      addInput: 'crosshair', addDecision: 'crosshair',
      connect: 'cell', delete: 'not-allowed',
    };
    return map[this.activeTool];
  }

  ngOnInit() {}
  ngOnDestroy() {}

  // ── Tools ────────────────────────────────────────────────────────────────
  selectTool(key: Tool) {
    this.activeTool = key;
    if (key !== 'connect') this.connectSrc = null;
  }

  resetTool() { this.activeTool = 'select'; this.connectSrc = null; }

  zoomBy(factor: number) { this.zoom = Math.min(3, Math.max(0.25, this.zoom * factor)); }
  resetView() { this.zoom = 0.9; this.pan = { x: 60, y: 60 }; }

  // ── Canvas events ────────────────────────────────────────────────────────
  private svgPoint(e: MouseEvent): Point {
    const rect = this.svgEl.nativeElement.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - this.pan.x) / this.zoom,
      y: (e.clientY - rect.top  - this.pan.y) / this.zoom,
    };
  }

  onSvgMouseDown(e: MouseEvent) {
    if (e.button !== 0) return;
    const pos = this.svgPoint(e);
    if (this.activeTool === 'addInput') {
      this.svc.addInput(`input${this.state().inputData.length + 1}`, pos.x - NODE_W.input / 2, pos.y - NODE_H.input / 2);
      this.activeTool = 'select'; return;
    }
    if (this.activeTool === 'addDecision') {
      this.svc.addDecision(`decision${this.state().decisions.length + 1}`, pos.x - NODE_W.decision / 2, pos.y - NODE_H.decision / 2);
      this.activeTool = 'select'; return;
    }
    if (this.activeTool === 'select') {
      this.panDragging = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
    }
    if (this.activeTool === 'connect') this.connectSrc = null;
  }

  onSvgMouseMove(e: MouseEvent) {
    const pos = this.svgPoint(e);
    this.mouse = pos;
    if (this.draggingId) {
      if (!this.lastMouse) return;
      this.svc.moveNode(this.draggingId, (e.clientX - this.lastMouse.x) / this.zoom, (e.clientY - this.lastMouse.y) / this.zoom);
      this.lastMouse = { x: e.clientX, y: e.clientY };
    } else if (this.panDragging && this.lastMouse) {
      this.pan = { x: this.pan.x + e.clientX - this.lastMouse.x, y: this.pan.y + e.clientY - this.lastMouse.y };
      this.lastMouse = { x: e.clientX, y: e.clientY };
    }
  }

  onSvgMouseUp() {
    this.draggingId = null;
    this.panDragging = false;
    this.lastMouse = null;
  }

  onWheel(e: WheelEvent) {
    e.preventDefault();
    const f = e.deltaY < 0 ? 1.1 : 0.9;
    const rect = this.svgEl.nativeElement.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const nz = Math.min(3, Math.max(0.25, this.zoom * f));
    this.pan = { x: mx - (mx - this.pan.x) * (nz / this.zoom), y: my - (my - this.pan.y) * (nz / this.zoom) };
    this.zoom = nz;
  }

  // ── Node events ──────────────────────────────────────────────────────────
  onNodeMouseDown(e: MouseEvent, id: string) {
    e.stopPropagation();
    this.hovNode = id;
    if (this.activeTool === 'delete') { this.svc.deleteNode(id); return; }
    if (this.activeTool === 'connect') {
      if (!this.connectSrc) { this.connectSrc = id; return; }
      if (this.connectSrc !== id && this.svc.isDecision(id)) {
        const dup = this.state().edges.some(e2 => e2.fromId === this.connectSrc && e2.toId === id);
        if (!dup) this.svc.addConnection(this.connectSrc!, id);
        this.connectSrc = null; this.activeTool = 'select';
      }
      return;
    }
    if (this.activeTool === 'select') {
      this.draggingId = id;
      this.lastMouse = { x: e.clientX, y: e.clientY };
    }
  }

  onNodeClick(e: MouseEvent, id: string) {
    e.stopPropagation();
    if (this.activeTool === 'connect' && !this.connectSrc) {
      this.connectSrc = id;
      return;
    }
    if (this.activeTool === 'select' && !this.draggingId && this.svc.isDecision(id)) {
      // Emit up to parent — parent will navigate to table view
      const dec = this.state().decisions.find(d => d.id === id);
      if (dec) this.openDecision.emit(dec);
    }
  }

  onNodeDblClick(e: MouseEvent, id: string, name: string) {
    e.stopPropagation();
    if (this.activeTool === 'select') { this.renamingId = id; this.renamingName = name; }
  }

  onEdgeClick(e: MouseEvent, edge: DmnEdge) {
    e.stopPropagation();
    if (this.activeTool === 'delete') this.svc.deleteEdge(edge.id);
  }

  onRenameConfirm(name: string) {
    if (this.renamingId) this.svc.renameNode(this.renamingId, name);
    this.renamingId = null;
  }

  // ── Output to parent ─────────────────────────────────────────────────────
  @Output() openDecision = new EventEmitter<DmnDecision>();

  // ── Template helpers ─────────────────────────────────────────────────────
  nodeById(id: string) { return this.svc.nodeById(id); }
  getCenter(n: any) { return getCenter(n); }
  calcEdge(src: any, tgt: any) { return getEdgePorts(src, tgt); }

  nodeStroke(id: string): string {
    if (this.connectSrc === id) return '#f59e0b';
    if (this.activeTool === 'delete' && this.hovNode === id) return '#dc2626';
    if (this.activeTool === 'connect' && this.connectSrc && this.hovNode === id) return '#f59e0b';
    return '#8090a8';
  }

  decisionDots(node: DmnDecision): Array<{ x: number; y: number; light: boolean }> {
    const dots: Array<{ x: number; y: number; light: boolean }> = [];
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 3; col++)
        dots.push({ x: node.x + 5 + col * 7, y: node.y + 14 + row * 7, light: col === 0 });
    return dots;
  }
}

// Need to add Output import
import { Output, EventEmitter } from '@angular/core';
