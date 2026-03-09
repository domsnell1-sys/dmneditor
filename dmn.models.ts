export const NODE_W_INPUT = 130;
export const NODE_W_DECISION = 180;
export const NODE_H_INPUT = 45;
export const NODE_H_DECISION = 80;

export interface DmnInputData { id: string; name: string; x: number; y: number; w: number; h: number; }
export interface DmnInputColumn { id: string; label: string; expression: string; typeRef: string; }
export interface DmnOutputColumn { id: string; label: string; name: string; typeRef: string; }
export interface DmnEntry { id: string; text: string; }
export interface DmnRule { id: string; index: number; inputEntries: DmnEntry[]; outputEntries: DmnEntry[]; }
export interface DmnTable { id: string; hitPolicy: string; inputs: DmnInputColumn[]; outputs: DmnOutputColumn[]; rules: DmnRule[]; }
export interface DmnRequirement { id: string; type: 'input' | 'decision'; href: string; }
export interface DmnDecision { id: string; name: string; x: number; y: number; w: number; h: number; requirements: DmnRequirement[]; table: DmnTable | null; }
export interface DmnEdge { id: string; reqId: string; fromId: string; toId: string; }
export interface DmnEdgePorts { sx: number; sy: number; tx: number; ty: number; }
export interface DmnState { inputData: DmnInputData[]; decisions: DmnDecision[]; edges: DmnEdge[]; }
export type ToolMode = 'select' | 'addInput' | 'addDecision' | 'connect' | 'delete';
export const HIT_POLICIES = ['UNIQUE','FIRST','PRIORITY','ANY','COLLECT','RULE ORDER','OUTPUT ORDER'] as const;
export const HP_COLOURS: Record<string, [string,string]> = {
  FIRST: ['#fef3c7','#92400e'], COLLECT: ['#d1fae5','#065f46'], UNIQUE: ['#dbeafe','#1e40af'],
  PRIORITY: ['#fce7f3','#831843'], ANY: ['#ede9fe','#4c1d95'],
  'RULE ORDER': ['#ffedd5','#9a3412'], 'OUTPUT ORDER': ['#ffedd5','#9a3412'],
};
