import { Component, Input, Output, EventEmitter, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DmnDecision, HitPolicy, HIT_POLICIES, HP_COLORS } from '../../models/dmn.models';
import { DmnStateService } from '../../services/dmn-state.service';

@Component({
  selector: 'dmn-decision-table',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dt-root">
      <!-- Header bar -->
      <div class="dt-header">
        <button class="btn-back" (click)="back.emit()">← View DRD</button>
        <div class="divider"></div>
        <span class="dt-title">{{ decision.name }}</span>

        <span class="hp-label">Hit policy:</span>
        <ng-container *ngIf="!editingHitPolicy; else hpSelect">
          <span class="hp-badge"
            [style.background]="hpColor.bg"
            [style.color]="hpColor.fg"
            [style.border]="'1px solid ' + hpColor.fg + '33'"
            (click)="editingHitPolicy = true"
            title="Click to change">
            {{ decision.table!.hitPolicy }}
          </span>
        </ng-container>
        <ng-template #hpSelect>
          <select autoFocus class="hp-select"
            [(ngModel)]="selectedHitPolicy"
            (change)="onHitPolicyChange()"
            (blur)="editingHitPolicy = false">
            <option *ngFor="let hp of hitPolicies" [value]="hp">{{ hp }}</option>
          </select>
        </ng-template>

        <div class="dt-actions">
          <button class="btn-secondary" (click)="svc.addInputColumn(decision.id)">+ Input col</button>
          <button class="btn-accent-light" (click)="svc.addOutputColumn(decision.id)">+ Output col</button>
          <button class="btn-primary" (click)="svc.addRule(decision.id)">+ Rule</button>
        </div>
      </div>

      <!-- Table -->
      <div class="dt-body" *ngIf="decision.table as t; else noTable">
        <div class="table-wrap">
          <table>
            <thead>
              <!-- Row 1: When / And / Then labels -->
              <tr class="row-labels">
                <th class="col-num"></th>
                <th *ngFor="let inp of t.inputs; let i = index" class="col-label-input">
                  {{ i === 0 ? 'When' : 'And' }}
                </th>
                <th *ngFor="let out of t.outputs; let i = index" class="col-label-output">
                  {{ i === 0 ? 'Then' : 'And' }}
                </th>
                <th class="col-del"></th>
              </tr>
              <!-- Row 2: Column names -->
              <tr class="row-names">
                <th class="col-num"></th>
                <th *ngFor="let inp of t.inputs" class="col-name-input">{{ inp.label }}</th>
                <th *ngFor="let out of t.outputs" class="col-name-output">{{ out.label || out.name }}</th>
                <th class="col-del"></th>
              </tr>
              <!-- Row 3: Type refs -->
              <tr class="row-types">
                <th class="col-num"></th>
                <th *ngFor="let inp of t.inputs" class="col-type">
                  <span class="type-badge" [class]="'type-' + inp.typeRef">{{ inp.typeRef }}</span>
                </th>
                <th *ngFor="let out of t.outputs" class="col-type output-bg">
                  <span class="type-badge" [class]="'type-' + out.typeRef">{{ out.typeRef }}</span>
                </th>
                <th class="col-del"></th>
              </tr>
            </thead>

            <tbody>
              <tr *ngIf="t.rules.length === 0">
                <td [attr.colspan]="t.inputs.length + t.outputs.length + 2" class="empty-msg">
                  No rules — click <strong>+ Rule</strong> to add one
                </td>
              </tr>
              <tr *ngFor="let rule of t.rules; let ri = index" class="data-row"
                [class.row-alt]="ri % 2 !== 0">
                <td class="cell-num">{{ rule.index }}</td>
                <!-- Input cells -->
                <td *ngFor="let entry of rule.inputEntries; let ci = index"
                  class="cell-editable"
                  (click)="startEdit(rule.id, entry.id, entry.text, false)">
                  <ng-container *ngIf="editKey === rule.id + '_' + entry.id; else view_in">
                    <input class="cell-input"
                      [value]="editValue"
                      #cellInput
                      autofocus
                      (input)="editValue = cellInput.value"
                      (blur)="commitEdit(rule.id, entry.id, false)"
                      (keydown.enter)="commitEdit(rule.id, entry.id, false)"
                      (keydown.escape)="cancelEdit()" />
                  </ng-container>
                  <ng-template #view_in>
                    <em *ngIf="!entry.text" class="empty-dash">–</em>
                    <span *ngIf="entry.text">{{ entry.text }}</span>
                  </ng-template>
                </td>
                <!-- Output cells -->
                <td *ngFor="let entry of rule.outputEntries"
                  class="cell-editable output-bg"
                  (click)="startEdit(rule.id, entry.id, entry.text, true)">
                  <ng-container *ngIf="editKey === rule.id + '_' + entry.id; else view_out">
                    <input class="cell-input"
                      [value]="editValue"
                      #cellOut
                      autofocus
                      (input)="editValue = cellOut.value"
                      (blur)="commitEdit(rule.id, entry.id, true)"
                      (keydown.enter)="commitEdit(rule.id, entry.id, true)"
                      (keydown.escape)="cancelEdit()" />
                  </ng-container>
                  <ng-template #view_out>
                    <em *ngIf="!entry.text" class="empty-dash">–</em>
                    <span *ngIf="entry.text">{{ entry.text }}</span>
                  </ng-template>
                </td>
                <!-- Delete rule -->
                <td class="col-del">
                  <button class="btn-del-row" (click)="svc.deleteRule(decision.id, rule.id)" title="Delete rule">✕</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="hint">💡 Click any cell to edit · click hit policy badge to change it</p>
      </div>

      <ng-template #noTable>
        <div class="no-table">No decision table</div>
      </ng-template>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; }

    .dt-root { display: flex; flex-direction: column; height: 100%; background: #eef0f4; }

    /* Header */
    .dt-header {
      display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
      padding: 10px 20px; background: #fff;
      border-bottom: 1px solid #d0d5dd;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .btn-back {
      background: #e8eefb; border: 1px solid #1a56db; color: #1a56db;
      border-radius: 6px; padding: 5px 14px; cursor: pointer;
      font-weight: 700; font-size: 12px; font-family: inherit;
    }
    .btn-back:hover { background: #d0ddf7; }
    .divider { width: 1px; height: 24px; background: #d0d5dd; }
    .dt-title { font-size: 18px; font-weight: 800; color: #101828; }
    .hp-label { font-size: 12px; color: #475467; }
    .hp-badge {
      font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 5px; cursor: pointer;
    }
    .hp-select { font-family: inherit; font-size: 12px; font-weight: 700; border: 1px solid #1a56db; border-radius: 5px; padding: 3px 8px; }
    .dt-actions { margin-left: auto; display: flex; gap: 8px; }
    .btn-secondary { padding: 5px 12px; background: #f2f4f7; border: 1px solid #d0d5dd; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 600; color: #475467; }
    .btn-accent-light { padding: 5px 12px; background: #e8eefb; border: 1px solid #1a56db; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 600; color: #1a56db; }
    .btn-primary { padding: 5px 16px; background: #1a56db; border: none; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 700; color: #fff; }
    .btn-secondary:hover { background: #e8eaed; }
    .btn-primary:hover { background: #1344b0; }

    /* Body */
    .dt-body { flex: 1; overflow: auto; padding: 20px; }
    .table-wrap { background: #fff; border-radius: 10px; border: 1px solid #d0d5dd; box-shadow: 0 2px 8px rgba(0,0,0,0.06); overflow: hidden; }
    .hint { margin-top: 10px; font-size: 11px; color: #98a2b3; }

    table { border-collapse: collapse; width: 100%; }

    /* Header rows */
    .row-labels th, .row-names th, .row-types th {
      background: #f8f9fb; text-align: left; padding: 5px 10px;
      border-right: 1px solid #d0d5dd; border-bottom: 1px solid #d0d5dd;
    }
    .col-num { width: 36px; }
    .col-del { width: 30px; border-right: none !important; }
    .col-label-input { font-size: 10px; font-weight: 700; color: #475467; text-transform: uppercase; letter-spacing: 0.05em; }
    .col-label-output { font-size: 10px; font-weight: 700; color: #1a56db; text-transform: uppercase; letter-spacing: 0.05em; background: #f0f5ff; }
    .col-name-input { font-size: 13px; font-weight: 700; color: #101828; border-bottom: 2px solid #8090a8 !important; }
    .col-name-output { font-size: 13px; font-weight: 700; color: #1a56db; background: #f0f5ff; border-bottom: 2px solid #1a56db !important; }
    .col-type { text-align: right; }

    .type-badge { font-size: 10px; font-family: monospace; font-weight: 600; padding: 1px 5px; border-radius: 3px; border: 1px solid #e4e7ec; }
    .type-boolean { background: #fff0f0; color: #b91c1c; }
    .type-number  { background: #f0f8ff; color: #1a56db; }
    .type-string  { background: #f2f4f7; color: #475467; }

    .output-bg { background: #fafbff; }
    .col-type.output-bg { background: #f0f5ff; }

    /* Data rows */
    .data-row td { border-right: 1px solid #d0d5dd; border-bottom: 1px solid #d0d5dd; background: #fff; }
    .data-row.row-alt td { background: #f9fafb; }
    .data-row:hover td { background: #eef4ff !important; }

    .cell-num { padding: 5px 10px; text-align: center; color: #98a2b3; font-size: 11px; font-weight: 700; }
    .cell-editable { padding: 6px 10px; font-family: monospace; font-size: 12px; color: #101828; cursor: text; min-width: 90px; max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cell-editable.output-bg { background: #fafbff; }
    .cell-input { width: 100%; padding: 5px 8px; border: none; background: transparent; font-family: monospace; font-size: 12px; outline: none; color: #101828; }
    .empty-dash { font-style: italic; color: #98a2b3; }

    .btn-del-row { background: none; border: none; cursor: pointer; color: #d0d5dd; font-size: 13px; padding: 2px; line-height: 1; }
    .btn-del-row:hover { color: #dc2626; }

    .empty-msg { padding: 32px; text-align: center; color: #98a2b3; font-size: 13px; }
    .no-table { padding: 40px; text-align: center; color: #475467; font-size: 16px; }
  `],
})
export class DecisionTableComponent {
  @Input({ required: true }) decision!: DmnDecision;
  @Output() back = new EventEmitter<void>();

  editingHitPolicy = false;
  selectedHitPolicy!: HitPolicy;
  editKey: string | null = null;
  editValue = '';
  isEditOutput = false;

  readonly hitPolicies = HIT_POLICIES;

  constructor(public svc: DmnStateService) {}

  ngOnInit() {
    this.selectedHitPolicy = this.decision.table?.hitPolicy ?? 'UNIQUE';
  }

  get hpColor() {
    return HP_COLORS[this.decision.table?.hitPolicy ?? 'UNIQUE'] ?? HP_COLORS['UNIQUE'];
  }

  onHitPolicyChange() {
    this.svc.setHitPolicy(this.decision.id, this.selectedHitPolicy);
    this.editingHitPolicy = false;
  }

  startEdit(ruleId: string, entryId: string, text: string, isOutput: boolean) {
    this.editKey = `${ruleId}_${entryId}`;
    this.editValue = text;
    this.isEditOutput = isOutput;
  }

  commitEdit(ruleId: string, entryId: string, isOutput: boolean) {
    if (this.editKey) {
      this.svc.setCellValue(this.decision.id, ruleId, entryId, this.editValue, isOutput);
      this.editKey = null;
    }
  }

  cancelEdit() { this.editKey = null; }
}
