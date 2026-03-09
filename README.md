# DMN Editor — Angular

Angular 18 port of the DMN Editor (previously built in React).

## Features

- **DRD Diagram view** — SVG canvas showing all decisions and input data nodes with connecting arrows
- **5 editing tools** — Select/drag, Add Input, Add Decision, Connect, Delete
- **Decision Table drill-down** — click any decision node to open its rule table
- **In-table editing** — click any cell to edit, add/remove rules and columns, change hit policy
- **XML tab** — live-generated DMN XML reflecting the current canvas state, with one-click copy
- **Rename** — double-click any node to rename it

## Project structure

```
src/app/dmn-editor/
├── models/
│   └── dmn.models.ts            # All TypeScript interfaces & constants
├── services/
│   ├── dmn-state.service.ts     # Signal-based state management (single source of truth)
│   ├── dmn-parser.service.ts    # parseDmn() + generateXml() pure functions
│   └── sample-xml.ts            # Built-in example DMN
└── components/
    ├── drd-canvas/
    │   └── drd-canvas.component.ts     # SVG canvas, tools, drag/connect/delete
    ├── decision-table/
    │   └── decision-table.component.ts # Rule table editor
    └── rename-modal/
        └── rename-modal.component.ts   # Rename dialog
```

## Setup

```bash
# Install dependencies (Node 18+)
npm install

# Start dev server
ng serve
# → http://localhost:4200
```

## Key Angular patterns used

| Pattern | Where |
|---|---|
| `signal()` / `computed()` | `DmnStateService` — all state as signals, no RxJS needed |
| Standalone components | All components — no NgModule required |
| `@Injectable({ providedIn: 'root' })` | `DmnStateService` — app-wide singleton |
| Template `*ngFor`, `*ngIf` | Canvas SVG rendering |
| SVG in template | `drd-canvas.component.ts` — inline SVG with Angular bindings |
| `(mousedown)` / `(mousemove)` / `(wheel)` | Canvas interaction |
| `@Input()` / `@Output()` / `EventEmitter` | Component communication |
| `effect()` | Keeping `selectedDecision` in sync after edits |

## Angular version compatibility

Requires Angular **17+** (uses `signal()`, `computed()`, `effect()`, standalone components).
Tested against Angular 18.

## Integrating into your existing CLMI app

1. Copy the `src/app/dmn-editor/` folder into your project's app directory.
2. Import `DmnEditorComponent` wherever you need it:

```typescript
// In your feature module or standalone component
import { DmnEditorComponent } from './dmn-editor/dmn-editor.component';

@Component({
  imports: [DmnEditorComponent],
  template: `<dmn-editor></dmn-editor>`,
})
export class MyFeatureComponent {}
```

3. The editor is fully self-contained — `DmnStateService` is tree-shakeable and provided at root automatically.
