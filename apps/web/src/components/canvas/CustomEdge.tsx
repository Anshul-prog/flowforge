import { BaseEdge, type EdgeProps, getBezierPath } from '@xyflow/react';

export function CustomEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  markerEnd,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        path={edgePath}
        style={{
          stroke: selected ? '#818CF8' : '#6366f1',
          strokeWidth: selected ? 3 : 2,
          filter: selected
            ? 'drop-shadow(0 0 6px #6366f180)'
            : 'drop-shadow(0 0 3px #6366f140)',
          transition: 'all 0.2s ease',
        }}
        markerEnd={markerEnd}
      />
      <circle r="3" fill="#818CF8">
        <animateMotion dur="2s" repeatCount="indefinite" path={edgePath} />
      </circle>
    </>
  );
}
