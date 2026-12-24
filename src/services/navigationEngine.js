/**
 * Pure indoor navigation logic based on mapped store coordinates and graph edges.
 * No randomness, no OCR, no fabricated distances.
 */

export const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const headingBetween = (from, to) => {
  // 0 deg = north (+y), 90 deg = east (+x)
  const radians = Math.atan2(to.x - from.x, to.y - from.y);
  return (radians * 180) / Math.PI;
};

const normalizeAngle = (deg) => {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a === -180) a = 180;
  return a;
};

/** Returns a spoken turn instruction based on geometric heading change. */
export function turnInstruction(fromHeading, toHeading) {
  if (!Number.isFinite(fromHeading) || !Number.isFinite(toHeading)) return 'Move forward';
  const delta = normalizeAngle(toHeading - fromHeading);
  if (Math.abs(delta) < 25) return 'Move forward';
  if (delta > 0 && Math.abs(delta) >= 155) return 'Turn around';
  if (delta < 0 && Math.abs(delta) >= 155) return 'Turn around';
  return delta > 0 ? 'Turn right' : 'Turn left';
}

export function buildAdjacency(edges) {
  const adjacency = new Map();
  const add = (from, to) => {
    if (!adjacency.has(from)) adjacency.set(from, new Set());
    adjacency.get(from).add(to);
  };
  for (const edge of edges) {
    add(edge.from_node ?? edge.from, edge.to_node ?? edge.to);
    add(edge.to_node ?? edge.to, edge.from_node ?? edge.from);
  }
  return adjacency;
}

/** Dijkstra shortest walkable path metres. Returns array of node objects or null. */
export function shortestPath(nodes, edges, startId, targetId) {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  if (!nodeMap.has(startId) || !nodeMap.has(targetId)) return null;
  if (startId === targetId) return [nodeMap.get(startId)];

  const adjacency = buildAdjacency(edges);
  const dist = new Map(nodes.map((n) => [n.id, Infinity]));
  const prev = new Map();
  const unvisited = new Set(nodes.map((n) => n.id));
  dist.set(startId, 0);

  while (unvisited.size > 0) {
    let current = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id);
      if (d < best) {
        best = d;
        current = id;
      }
    }
    if (current == null || best === Infinity) break;
    if (current === targetId) break;
    unvisited.delete(current);

    const neighbors = adjacency.get(current) || new Set();
    for (const neighborId of neighbors) {
      if (!unvisited.has(neighborId) || !nodeMap.has(neighborId)) continue;
      const alt = best + distanceBetween(nodeMap.get(current), nodeMap.get(neighborId));
      if (alt < dist.get(neighborId)) {
        dist.set(neighborId, alt);
        prev.set(neighborId, current);
      }
    }
  }

  if (!prev.has(targetId) && startId !== targetId) return null;
  const path = [];
  let cursor = targetId;
  while (cursor) {
    path.unshift(nodeMap.get(cursor));
    if (cursor === startId) break;
    cursor = prev.get(cursor);
  }
  return path[0]?.id === startId ? path : null;
}

export function pathDistance(path) {
  if (!path || path.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < path.length; i += 1) total += distanceBetween(path[i - 1], path[i]);
  return total;
}

/**
 * Build step-by-step spoken instructions along the shortest path.
 * Each step uses actual distances between mapped coordinates and geometric turns.
 */
export function buildInstructions(nodes, edges, fromNodeId, targetNodeId) {
  const path = shortestPath(nodes, edges, fromNodeId, targetNodeId);
  if (!path) return null;

  const steps = [];
  let traveled = 0;
  for (let i = 1; i < path.length; i += 1) {
    const prev = path[i - 1];
    const current = path[i];
    const segmentMeters = distanceBetween(prev, current);
    const isDestination = current.type === 'shelf' && i === path.length - 1;
    let direction = 'Move forward';
    if (i > 1) {
      const incomingHeading = headingBetween(path[i - 2], prev);
      const outgoingHeading = headingBetween(prev, current);
      direction = turnInstruction(incomingHeading, outgoingHeading);
    }
    const turnAlert = direction !== 'Move forward';
    let spoken;
    if (isDestination) {
      spoken = `${direction} to ${current.label}. Destination ahead.`;
    } else if (turnAlert) {
      spoken = `${direction}, then continue ${Math.round(segmentMeters)} metres toward ${current.label}.`;
    } else {
      spoken = `${direction} ${Math.round(segmentMeters)} metres toward ${current.label}.`;
    }
    steps.push({
      index: steps.length,
      fromNodeId: prev.id,
      toNodeId: current.id,
      direction,
      turnAlert,
      segmentMeters,
      distanceRemainingMeters: pathDistance(path.slice(i - 1)),
      spoken,
      destinationAhead: isDestination,
      label: current.label,
    });
    traveled += segmentMeters;
  }

  return {
    path,
    steps,
    totalDistanceMeters: traveled,
    destination: path[path.length - 1],
    start: path[0],
    arrived: path.length === 1,
  };
}

/**
 * Given a current position (x, y) and optionally its snapped node, find the
 * exact next instruction on the planned path to the destination.
 */
export function instructionFromPosition(nodes, edges, position, targetNodeId, previousHeading = 0) {
  if (!position || !position.available) return null;
  const startNodeId = position.nodeId || nearestNodeId(nodes, position.x, position.y)?.id;
  if (!startNodeId) return null;
  const route = buildInstructions(nodes, edges, startNodeId, targetNodeId);
  if (!route) return null;
  if (route.arrived) {
    return {
      arrived: true,
      distanceMeters: 0,
      spoken: `You have arrived at ${route.destination.label}.`,
      step: null,
      route,
    };
  }
  const step = route.steps[0];
  const nextNode = nodes.find((n) => n.id === step.toNodeId);
  const directDistance = distanceBetween(position, nextNode || position);
  const heading = previousHeading ?? (nextNode ? headingBetween(position, nextNode) : 0);
  const direction = turnInstruction(heading, nextNode ? headingBetween(position, nextNode) : heading);
  const turnNote = step.direction !== 'Move forward' ? `${step.direction} ahead, then ` : '';
  return {
    arrived: false,
    distanceMeters: Math.max(0, directDistance),
    remainingRouteMeters: route.totalDistanceMeters,
    spoken: direction === 'Move forward'
      ? `${turnNote}Move forward ${Math.round(directDistance)} metres to ${step.label}.`
      : `${direction}, then move ${Math.round(directDistance)} metres to ${step.label}.`,
    direction,
    turnAlert: step.turnAlert || direction !== 'Move forward',
    step,
    route,
  };
}

export function nearestNodeId(nodes, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const node of nodes) {
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best || null;
}
