/** Output node rendered on the Workflows React Flow canvas. */

import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import WorkflowNodeCard from './WorkflowNodeCard';
import type { WorkflowFlowNode } from '../WorkflowNode.types';

/** Renders an workflow output node. */
export default function OutputNode(props: NodeProps<WorkflowFlowNode>) {
  return (
    <WorkflowNodeCard id={props.id} data={props.data} selected={props.selected}>
      <Handle type="target" position={Position.Left} />
    </WorkflowNodeCard>
  );
}
