/** Input node rendered on the Workflows React Flow canvas. */

import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import WorkflowNodeCard from './WorkflowNodeCard';
import type { WorkflowFlowNode } from '../WorkflowNode.types';

/** Renders an workflow input node. */
export default function InputNode(props: NodeProps<WorkflowFlowNode>) {
  return (
    <WorkflowNodeCard id={props.id} data={props.data} selected={props.selected}>
      <Handle type="source" position={Position.Right} />
    </WorkflowNodeCard>
  );
}
