import { Component, inject, signal, effect, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DmnStateService } from './services/dmn-state.service';
import { DrdCanvasComponent } from './components/drd-canvas/drd-canvas.component';
import { DecisionTableComponent } from './components/decision-table/decision-table.component';
import { DmnDecision } from './models/dmn.models';

type Tab = 'diagram' | 'xml';

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/" xmlns:dmndi="https://www.omg.org/spec/DMN/20191111/DMNDI/" xmlns:dc="http://www.omg.org/spec/DMN/20180521/DC/" id="Def1" name="DRD" namespace="http://camunda.org/schema/1.0/dmn">
  <decision id="Decision_pkg" name="Package">
    <informationRequirement id="req_1"><requiredInput href="#ID_ct"/></informationRequirement>
    <informationRequirement id="req_2"><requiredInput href="#ID_rt"/></informationRequirement>
    <informationRequirement id="req_3"><requiredInput href="#ID_cs"/></informationRequirement>
    <decisionTable id="dt_pkg" hitPolicy="FIRST">
      <input id="i_ct" label="Client Type"><inputExpression id="ie_ct" typeRef="string"><text>clientType</text></inputExpression></input>
      <input id="i_rt" label="Role Type"><inputExpression id="ie_rt" typeRef="string"><text>roleType</text></inputExpression></input>
      <input id="i_cs" label="Client Status"><inputExpression id="ie_cs" typeRef="string"><text>clientStatus</text></inputExpression></input>
      <output id="o_pkg" label="Package" name="package" typeRef="string"/>
      <rule id="r1"><inputEntry id="ri1"><text></text></inputEntry><inputEntry id="ri2"><text>"JAH","IND"</text></inputEntry><inputEntry id="ri3"><text></text></inputEntry><outputEntry id="ro1"><text>"FullConnect"</text></outputEntry></rule>
      <rule id="r2"><inputEntry id="ri4"><text>"JNT"</text></inputEntry><inputEntry id="ri5"><text>"JAH","JNT"</text></inputEntry><inputEntry id="ri6"><text></text></inputEntry><outputEntry id="ro2"><text>"Full"</text></outputEntry></rule>
      <rule id="r3"><inputEntry id="ri7"><text>"IND","JNT"</text></inputEntry><inputEntry id="ri8"><text>"POAG","POAE"</text></inputEntry><inputEntry id="ri9"><text></text></inputEntry><outputEntry id="ro3"><text>"Standard"</text></outputEntry></rule>
      <rule id="r4"><inputEntry id="ri10"><text>"SELF"</text></inputEntry><inputEntry id="ri11"><text>"SELF"</text></inputEntry><inputEntry id="ri12"><text>"None"</text></inputEntry><outputEntry id="ro4"><text>"Light"</text></outputEntry></rule>
    </decisionTable>
  </decision>
  <decision id="Decision_ap" name="AppPackage">
    <informationRequirement id="req_ap1"><requiredDecision href="#Decision_pkg"/></informationRequirement>
    <informationRequirement id="req_ap2"><requiredInput href="#ID_pt"/></informationRequirement>
    <decisionTable id="dt_ap" hitPolicy="COLLECT">
      <input id="i_ap1" label="Package"><inputExpression id="ie_ap1" typeRef="string"><text>package</text></inputExpression></input>
      <input id="i_ap2" label="Party Type"><inputExpression id="ie_ap2" typeRef="string"><text>partyType</text></inputExpression></input>
      <output id="o_ap1" label="App" name="app" typeRef="string"/>
      <output id="o_ap2" label="IsKyc" name="isKyc" typeRef="boolean"/>
      <rule id="ap1"><inputEntry id="api1"><text>"Standard"</text></inputEntry><inputEntry id="api2"><text>"Person"</text></inputEntry><outputEntry id="apo1"><text>"PersonDetails"</text></outputEntry><outputEntry id="apo2"><text>true</text></outputEntry></rule>
      <rule id="ap2"><inputEntry id="api3"><text>"Standard"</text></inputEntry><inputEntry id="api4"><text>"Organisation"</text></inputEntry><outputEntry id="apo3"><text>"OrganisationDetails"</text></outputEntry><outputEntry id="apo4"><text>true</text></outputEntry></rule>
      <rule id="ap3"><inputEntry id="api5"><text>"Full"</text></inputEntry><inputEntry id="api6"><text></text></inputEntry><outputEntry id="apo5"><text>"ClientRoles"</text></outputEntry><outputEntry id="apo6"><text>false</text></outputEntry></rule>
    </decisionTable>
  </decision>
  <inputData id="ID_ct" name="clientType"/>
  <inputData id="ID_rt" name="roleType"/>
  <inputData id="ID_cs" name="clientStatus"/>
  <inputData id="ID_pt" name="partyType"/>
  <dmndi:DMNDI><dmndi:DMNDiagram>
    <dmndi:DMNShape dmnElementRef="Decision_pkg"><dc:Bounds height="80" width="180" x="380" y="240"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="Decision_ap"><dc:Bounds height="80" width="180" x="380" y="380"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="ID_ct"><dc:Bounds height="45" width="130" x="80" y="110"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="ID_rt"><dc:Bounds height="45" width="130" x="260" y="110"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="ID_cs"><dc:Bounds height="45" width="130" x="440" y="110"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="ID_pt"><dc:Bounds height="45" width="130" x="620" y="360"/></dmndi:DMNShape>
  </dmndi:DMNDiagram></dmndi:DMNDI>
</definitions>`;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, DrdCanvasComponent, DecisionTableComponent],
  template: `
    <div class="app-shell">
      <!-- App header -->
      <header class="app-header">
        <span class="brand"><span class="brand-icon">▭</span> DMN Editor</span>
        <ng-container *ngIf="!selectedDecision()">
          <button class="tab-btn" [class.active]="tab() === 'diagram'" (click)="tab.set('diagram')">Diagram</button>
          <button class="tab-btn" [class.active]="tab() === 'xml'"     (click)="tab.set('xml')">XML</button>
          <button *ngIf="tab() === 'xml'" class="btn-copy" (click)="copyXml()">Copy</button>
        </ng-container>
      </header>

      <!-- Body -->
      <main class="app-body">
        <app-decision-table
          *ngIf="selectedDecision()"
          [decision]="selectedDecision()!"
          (back)="selectedDecision.set(null)">
        </app-decision-table>

        <app-drd-canvas
          *ngIf="!selectedDecision() && tab() === 'diagram'"
          #canvas>
        </app-drd-canvas>

        <div *ngIf="!selectedDecision() && tab() === 'xml'" class="xml-view">
          <pre>{{ svc.xml() }}</pre>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .app-shell { display: flex; flex-direction: column; height: 100vh; font-family: 'IBM Plex Sans','Segoe UI',sans-serif; background: #eef0f4; }

    .app-header { display: flex; align-items: center; background: #1c2333; border-bottom: 1px solid rgba(255,255,255,.08); padding: 0 20px; height: 46px; flex-shrink: 0; box-shadow: 0 2px 8px rgba(0,0,0,.3); }
    .brand      { font-size: 14px; font-weight: 800; color: #fff; margin-right: 28px; letter-spacing: -.01em; }
    .brand-icon { color: #f59e0b; margin-right: 6px; }

    .tab-btn { background: none; border: none; cursor: pointer; padding: 0 14px; height: 46px; font-family: inherit; font-size: 13px; color: #c9d1e0; border-bottom: 2px solid transparent; transition: all .15s; }
    .tab-btn.active { font-weight: 700; color: #fff; border-bottom-color: #f59e0b; }

    .btn-copy { margin-left: 10px; padding: 4px 14px; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.2); border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 12px; color: #c9d1e0; }

    .app-body { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
    .app-body > * { flex: 1; }

    .xml-view     { height: 100%; overflow: auto; background: #1e1e2e; padding: 24px; }
    .xml-view pre { font-family: 'IBM Plex Mono',monospace; font-size: 12px; line-height: 1.7; color: #cdd6f4; margin: 0; white-space: pre-wrap; word-break: break-all; }
  `]
})
export class AppComponent implements AfterViewInit {
  readonly svc = inject(DmnStateService);

  tab              = signal<Tab>('diagram');
  selectedDecision = signal<DmnDecision | null>(null);

  @ViewChild('canvas') canvasRef?: DrdCanvasComponent;

  constructor() {
    this.svc.loadXML(SAMPLE_XML);
    // Keep selectedDecision fresh when decisions in state change
    effect(() => {
      const dec = this.selectedDecision();
      const s   = this.svc.state(); // reactive dependency
      if (dec) {
        const updated = this.svc.getDecision(dec.id);
        if (!updated) this.selectedDecision.set(null);
      }
    });
  }

  ngAfterViewInit(): void {
    this.wireCanvas();
  }

  // Called when *ngIf re-creates the canvas (switching tabs)
  ngAfterViewChecked(): void {
    this.wireCanvas();
  }

  private _wiredCanvas?: DrdCanvasComponent;
  private wireCanvas(): void {
    if (this.canvasRef && this.canvasRef !== this._wiredCanvas) {
      this._wiredCanvas = this.canvasRef;
      this.canvasRef.onDecisionOpen = (dec: DmnDecision) => {
        const fresh = this.svc.getDecision(dec.id);
        this.selectedDecision.set(fresh ?? dec);
      };
    }
  }

  copyXml(): void {
    try { navigator.clipboard.writeText(this.svc.xml()); } catch {}
  }
}
