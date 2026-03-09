import { Injectable, signal, computed } from '@angular/core';
import {
  DmnState, DmnInputData, DmnDecision, DmnEdge,
  DmnTable, DmnRule, DmnRequirement, DmnInputColumn, DmnOutputColumn,
  NODE_W_INPUT, NODE_W_DECISION, NODE_H_INPUT, NODE_H_DECISION
} from '../models/dmn.models';

// re-export constants the service needs
export const NODE_W = { decision: 180, input: 130 };
export const NODE_H = { decision: 80,  input: 45  };

let _seq = 3000;
export function uid(prefix = 'id'): string {
  return `${prefix}_${(++_seq).toString(36)}`;
}

// ─── XML parser ──────────────────────────────────────────────────────────────
export function parseDMN(xmlString: string): DmnState {
  const doc = new DOMParser().parseFromString(xmlString, 'application/xml');
  const NS   = 'https://www.omg.org/spec/DMN/20191111/MODEL/';
  const DDNS = 'https://www.omg.org/spec/DMN/20191111/DMNDI/';
  const DCNS = 'http://www.omg.org/spec/DMN/20180521/DC/';

  const g = (el: Element | Document, tag: string, ns = NS) =>
    Array.from(el.getElementsByTagNameNS(ns, tag));
  const a = (el: Element | null | undefined, k: string) => el?.getAttribute(k) ?? '';

  // Shapes
  const shapes: Record<string, { x: number; y: number; w: number; h: number }> = {};
  g(doc, 'DMNShape', DDNS).forEach(s => {
    const b = s.getElementsByTagNameNS(DCNS, 'Bounds')[0];
    if (b) shapes[a(s, 'dmnElementRef')] = {
      x: +a(b, 'x'), y: +a(b, 'y'), w: +a(b, 'width'), h: +a(b, 'height')
    };
  });

  const inputData: DmnInputData[] = g(doc, 'inputData').map(el => {
    const id = a(el, 'id');
    const sh = shapes[id] ?? {};
    return { id, name: a(el, 'name'), x: sh.x ?? 100, y: sh.y ?? 100, w: sh.w || NODE_W.input, h: sh.h || NODE_H.input };
  });

  const decisions: DmnDecision[] = g(doc, 'decision').map(el => {
    const id = a(el, 'id');
    const sh = shapes[id] ?? { x: 400, y: 300 };
    const reqs: DmnRequirement[] = g(el, 'informationRequirement').map(r => {
      const ri = r.getElementsByTagNameNS(NS, 'requiredInput')[0];
      const rd = r.getElementsByTagNameNS(NS, 'requiredDecision')[0];
      return { id: a(r, 'id'), type: ri ? 'input' : 'decision', href: a(ri ?? rd, 'href').replace('#', '') };
    });
    const dtEl = el.getElementsByTagNameNS(NS, 'decisionTable')[0];
    let table: DmnTable | null = null;
    if (dtEl) {
      const inputs: DmnInputColumn[] = g(dtEl, 'input').map(i => {
        const expr = i.getElementsByTagNameNS(NS, 'inputExpression')[0];
        return { id: a(i, 'id'), label: a(i, 'label'), expression: expr?.getElementsByTagNameNS(NS, 'text')[0]?.textContent ?? '', typeRef: a(expr, 'typeRef') || 'string' };
      });
      const outputs: DmnOutputColumn[] = g(dtEl, 'output').map(o => ({
        id: a(o, 'id'), label: a(o, 'label'), name: a(o, 'name'), typeRef: a(o, 'typeRef') || 'string'
      }));
      const rules: DmnRule[] = g(dtEl, 'rule').map((r, idx) => ({
        id: a(r, 'id'), index: idx + 1,
        inputEntries:  g(r, 'inputEntry').map(e => ({ id: a(e, 'id'), text: e.getElementsByTagNameNS(NS, 'text')[0]?.textContent ?? '' })),
        outputEntries: g(r, 'outputEntry').map(e => ({ id: a(e, 'id'), text: e.getElementsByTagNameNS(NS, 'text')[0]?.textContent ?? '' })),
      }));
      table = { id: a(dtEl, 'id'), hitPolicy: a(dtEl, 'hitPolicy') || 'UNIQUE', inputs, outputs, rules };
    }
    return { id, name: a(el, 'name'), x: sh.x, y: sh.y, w: sh.w || NODE_W.decision, h: sh.h || NODE_H.decision, requirements: reqs, table };
  });

  const edges: DmnEdge[] = [];
  decisions.forEach(d =>
    (d.requirements ?? []).forEach(r =>
      edges.push({ id: uid('edge'), reqId: r.id, fromId: r.href, toId: d.id })
    )
  );

  return { inputData, decisions, edges };
}

// ─── XML generator ───────────────────────────────────────────────────────────
export function generateXML(state: DmnState): string {
  const L: string[] = [];
  L.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  L.push(`<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/" xmlns:dmndi="https://www.omg.org/spec/DMN/20191111/DMNDI/" xmlns:dc="http://www.omg.org/spec/DMN/20180521/DC/" id="Def1" name="DRD" namespace="http://camunda.org/schema/1.0/dmn">`);
  state.decisions.forEach(d => {
    L.push(`  <decision id="${d.id}" name="${d.name}">`);
    (d.requirements ?? []).forEach(r => {
      L.push(`    <informationRequirement id="${r.id}">`);
      L.push(`      <${r.type === 'input' ? 'requiredInput' : 'requiredDecision'} href="#${r.href}"/>`);
      L.push(`    </informationRequirement>`);
    });
    if (d.table) {
      L.push(`    <decisionTable id="${d.table.id}" hitPolicy="${d.table.hitPolicy}">`);
      d.table.inputs.forEach(i =>
        L.push(`      <input id="${i.id}" label="${i.label}"><inputExpression id="${uid()}" typeRef="${i.typeRef}"><text>${i.expression}</text></inputExpression></input>`)
      );
      d.table.outputs.forEach(o =>
        L.push(`      <output id="${o.id}" label="${o.label ?? ''}" name="${o.name ?? ''}" typeRef="${o.typeRef}"/>`)
      );
      d.table.rules.forEach(r => {
        L.push(`      <rule id="${r.id}">`);
        r.inputEntries.forEach(e  => L.push(`        <inputEntry id="${e.id}"><text>${e.text}</text></inputEntry>`));
        r.outputEntries.forEach(e => L.push(`        <outputEntry id="${e.id}"><text>${e.text}</text></outputEntry>`));
        L.push(`      </rule>`);
      });
      L.push(`    </decisionTable>`);
    }
    L.push(`  </decision>`);
  });
  state.inputData.forEach(n => L.push(`  <inputData id="${n.id}" name="${n.name}"/>`));
  L.push(`  <dmndi:DMNDI><dmndi:DMNDiagram>`);
  [...state.decisions, ...state.inputData].forEach(n =>
    L.push(`    <dmndi:DMNShape dmnElementRef="${n.id}"><dc:Bounds height="${n.h}" width="${n.w}" x="${Math.round(n.x)}" y="${Math.round(n.y)}"/></dmndi:DMNShape>`)
  );
  L.push(`  </dmndi:DMNDiagram></dmndi:DMNDI>`);
  L.push(`</definitions>`);
  return L.join('\n');
}

// ─── State Service ────────────────────────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class DmnStateService {

  private readonly _state = signal<DmnState>({ inputData: [], decisions: [], edges: [] });

  readonly state  = this._state.asReadonly();
  readonly xml    = computed(() => generateXML(this._state()));
  readonly allNodes = computed(() => ([...this._state().inputData, ...this._state().decisions] as Array<DmnInputData | DmnDecision>));
  readonly nodeMap  = computed(() => new Map(this.allNodes().map(n => [n.id, n])));

  loadXML(xmlString: string): void {
    try { this._state.set(parseDMN(xmlString)); }
    catch (e) { console.error('DMN parse error', e); }
  }

  addInput(name: string, x: number, y: number): void {
    this._state.update(s => ({
      ...s,
      inputData: [...s.inputData, { id: uid('InputData'), name, x, y, w: NODE_W.input, h: NODE_H.input }]
    }));
  }

  addDecision(name: string, x: number, y: number): void {
    this._state.update(s => ({
      ...s,
      decisions: [...s.decisions, {
        id: uid('Decision'), name, x, y, w: NODE_W.decision, h: NODE_H.decision,
        requirements: [],
        table: { id: uid('dt'), hitPolicy: 'UNIQUE', inputs: [], outputs: [{ id: uid('out'), label: 'result', name: 'result', typeRef: 'string' }], rules: [] }
      }]
    }));
  }

  moveNode(id: string, dx: number, dy: number): void {
    const mv = (arr: any[]) => arr.map(n => n.id === id ? { ...n, x: n.x + dx, y: n.y + dy } : n);
    this._state.update(s => ({ ...s, inputData: mv(s.inputData), decisions: mv(s.decisions) }));
  }

  addConnection(fromId: string, toId: string): void {
    const s = this._state();
    const isInput = s.inputData.some(n => n.id === fromId);
    const reqId   = uid('req');
    const newReq: DmnRequirement = { id: reqId, type: isInput ? 'input' : 'decision', href: fromId };
    this._state.update(st => ({
      ...st,
      decisions: st.decisions.map(d => d.id === toId ? { ...d, requirements: [...(d.requirements ?? []), newReq] } : d),
      edges: [...st.edges, { id: uid('edge'), reqId, fromId, toId }]
    }));
  }

  renameNode(id: string, name: string): void {
    this._state.update(s => ({
      ...s,
      inputData: s.inputData.map(n => n.id === id ? { ...n, name } : n),
      decisions: s.decisions.map(n => n.id === id ? { ...n, name } : n),
    }));
  }

  deleteNode(id: string): void {
    this._state.update(s => ({
      ...s,
      inputData: s.inputData.filter(n => n.id !== id),
      decisions: s.decisions.filter(n => n.id !== id).map(d => ({ ...d, requirements: (d.requirements ?? []).filter(r => r.href !== id) })),
      edges: s.edges.filter(e => e.fromId !== id && e.toId !== id),
    }));
  }

  deleteEdge(edgeId: string): void {
    const s   = this._state();
    const edge = s.edges.find(e => e.id === edgeId);
    if (!edge) return;
    this._state.update(st => ({
      ...st,
      edges: st.edges.filter(e => e.id !== edgeId),
      decisions: st.decisions.map(d => d.id === edge.toId ? { ...d, requirements: (d.requirements ?? []).filter(r => r.id !== edge.reqId) } : d),
    }));
  }

  updateTable(decisionId: string, table: DmnTable): void {
    this._state.update(s => ({
      ...s,
      decisions: s.decisions.map(d => d.id === decisionId ? { ...d, table } : d)
    }));
  }

  getDecision(id: string): DmnDecision | undefined {
    return this._state().decisions.find(d => d.id === id);
  }

  isDecision(id: string): boolean {
    return this._state().decisions.some(d => d.id === id);
  }
}
