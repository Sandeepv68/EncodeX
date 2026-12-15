/** Operation node rendered on the Workflows React Flow canvas. */

import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import WorkflowNodeCard from './WorkflowNodeCard';
import type { WorkflowFlowNode } from '../WorkflowNode.types';

/** Renders an executable workflow operation node. */
export default function OperationNode(props: NodeProps<WorkflowFlowNode>) {
  return (
    <WorkflowNodeCard id={props.id} data={props.data} selected={props.selected}>
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />
    </WorkflowNodeCard>
  );
}
