# System diagram

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

The system as it stands: its components, its stores, the systems outside it, and how data moves
between them. One `##` section per diagram, each a single Mermaid diagram.

- An instance that drew `architecture-diagram.md` updates this file in its own branch, before
  merge, to match what was built, not what design planned. An instance that drew none leaves it
  alone.
- Edit only the diagrams the work touched and leave the rest as written. Never regenerate the
  whole file.
- Read it head first: the section headings, then only the diagrams the work touches.
- Mermaid only. Before drawing or changing a diagram, read `.aidlc/guidance/mermaid-diagrams.md`.
- Replace the placeholder section below with the first real diagram, and name each section after
  what its diagram shows.

## Legend

Shape carries the meaning, never colour alone.

```mermaid
flowchart LR
  component[Component: a service, process or package]
  store[(Store: a database, queue or bucket)]
  external([External system: something this project does not run])
  subgraph boundary [Boundary: an account, network, tenant or trust zone]
    inside[Component inside the boundary]
  end
  component -->|synchronous call| store
  component -.->|asynchronous message or event| external
```

## <Diagram name>

<One sentence: what this diagram shows and where it stops.>

```mermaid
flowchart LR
  component[Component name] -->|what it sends| store[(Store name)]
```
