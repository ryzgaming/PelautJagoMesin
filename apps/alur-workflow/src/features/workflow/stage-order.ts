import type {Graph,Step} from './flow.ts';

/** Stable topological order; siblings stay parallel and disconnected drafts remain visible. */
export function orderedStages(graph:Graph):Step[] {
  const pending=new Map(graph.nodes.map(node=>[node.id,node]));
  const result:Step[]=[];
  while(pending.size){
    const ready=[...pending.values()].filter(node=>!graph.edges.some(edge=>edge.to===node.id&&pending.has(edge.from)));
    // Invalid/cyclic imported drafts must not freeze the interface.
    if(!ready.length){result.push(...pending.values());break;}
    for(const node of ready){result.push(node);pending.delete(node.id);}
  }
  return result;
}
