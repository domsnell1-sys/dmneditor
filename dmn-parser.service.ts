import {
  DmnState, DmnDecision, DmnInputData, DmnEdge,
  DmnTable, DmnInputColumn, DmnOutputColumn, DmnRule,
  DmnRequirement, NODE_W, NODE_H,
} from '../models/dmn.models';

let _pSeq = 4000;
const puid = (p = 'p') => `${p}_${(++_pSeq).toString(36)}`;

export function parseDmn(xml: string): DmnState {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const NS   = 'https://www.omg.org/spec/DMN/20191111/MODEL/';
  const DDI  = 'https://www.omg.org/spec/DMN/20191111/DMNDI/';
  const DC   = 'http://www.omg.org/spec/DMN/20180521/DC/';

  const g = (el: Element | Document, tag: string, ns = NS) =>
    Array.from(el.getElementsByTagNameNS(ns, tag));
  const a = (el: Element | null, k: string) => el?.getAttribute(k) ?? '';

  // DMNDI shape positions
  const shapes: Record<string, { x: number; y: number; w: number; h: number }> = {};
  g(doc, 'DMNShape', DDI).forEach(s => {
    const b = s.getElementsByTagNameNS(DC, 'Bounds')[0] as Element | undefined;
    if (b) shapes[a(s, 'dmnElementRef')] = {
      x: parseFloat(a(b, 'x')), y: parseFloat(a(b, 'y')),
      w: parseFloat(a(b, 'width')), h: parseFloat(a(b, 'height')),
    };
  });

  const inputData: DmnInputData[] = g(doc, 'inputData').map(el => {
    const id = a(el as Element, 'id');
    const sh = shapes[id] ?? {};
    return {
      id,
      name: a(el as Element, 'name'),
      x: sh.x ?? 100, y: sh.y ?? 100,
      w: sh.w || NODE_W.input, h: sh.h || NODE_H.input,
    };
  });

  const decisions: DmnDecision[] = g(doc, 'decision').map(el => {
    const id = a(el as Element, 'id');
    const sh = shapes[id] ?? { x: 400, y: 300 };

    const reqs: DmnRequirement[] = g(el as Element, 'informationRequirement').map(r => {
      const ri = (r as Element).getElementsByTagNameNS(NS, 'requiredInput')[0] as Element | undefined;
      const rd = (r as Element).getElementsByTagNameNS(NS, 'requiredDecision')[0] as Element | undefined;
      return {
        id: a(r as Element, 'id'),
        type: ri ? 'input' : 'decision',
        href: a((ri ?? rd) as Element, 'href').replace('#', ''),
      };
    });

    const dtEl = (el as Element).getElementsByTagNameNS(NS, 'decisionTable')[0] as Element | undefined;
    let table: DmnTable | null = null;
    if (dtEl) {
      const inputs: DmnInputColumn[] = g(dtEl, 'input').map(i => {
        const expr = (i as Element).getElementsByTagNameNS(NS, 'inputExpression')[0] as Element | undefined;
        return {
          id: a(i as Element, 'id'),
          label: a(i as Element, 'label'),
          expression: expr?.getElementsByTagNameNS(NS, 'text')[0]?.textContent ?? '',
          typeRef: a(expr as Element ?? null, 'typeRef') || 'string',
        };
      });
      const outputs: DmnOutputColumn[] = g(dtEl, 'output').map(o => ({
        id: a(o as Element, 'id'),
        label: a(o as Element, 'label'),
        name: a(o as Element, 'name'),
        typeRef: a(o as Element, 'typeRef') || 'string',
      }));
      const rules: DmnRule[] = g(dtEl, 'rule').map((r, idx) => ({
        id: a(r as Element, 'id'),
        index: idx + 1,
        inputEntries:  g(r as Element, 'inputEntry').map(e => ({ id: a(e as Element, 'id'), text: e.getElementsByTagNameNS(NS, 'text')[0]?.textContent ?? '' })),
        outputEntries: g(r as Element, 'outputEntry').map(e => ({ id: a(e as Element, 'id'), text: e.getElementsByTagNameNS(NS, 'text')[0]?.textContent ?? '' })),
      }));
      table = {
        id: a(dtEl, 'id'),
        hitPolicy: (a(dtEl, 'hitPolicy') || 'UNIQUE') as any,
        inputs, outputs, rules,
      };
    }

    return {
      id, name: a(el as Element, 'name'),
      x: sh.x, y: sh.y,
      w: sh.w || NODE_W.decision, h: sh.h || NODE_H.decision,
      requirements: reqs, table,
    };
  });

  const edges: DmnEdge[] = [];
  decisions.forEach(d =>
    (d.requirements ?? []).forEach(r =>
      edges.push({ id: puid('edge'), reqId: r.id, fromId: r.href, toId: d.id })
    )
  );

  return { inputData, decisions, edges };
}

export function generateXml(state: DmnState): string {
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
        L.push(`      <input id="${i.id}" label="${i.label}"><inputExpression id="ie_${i.id}" typeRef="${i.typeRef}"><text>${i.expression}</text></inputExpression></input>`)
      );
      d.table.outputs.forEach(o =>
        L.push(`      <output id="${o.id}" label="${o.label ?? ''}" name="${o.name ?? ''}" typeRef="${o.typeRef}"/>`)
      );
      d.table.rules.forEach(r => {
        L.push(`      <rule id="${r.id}">`);
        r.inputEntries.forEach(e => L.push(`        <inputEntry id="${e.id}"><text>${e.text}</text></inputEntry>`));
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
