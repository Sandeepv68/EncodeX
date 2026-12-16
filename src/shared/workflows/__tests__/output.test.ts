import { describe, expect, it } from 'vitest';
import { outputNodeData } from '../output';

describe('workflow output node data', () => {
  it('derives the extension from a path that names one', () => {
    expect(outputNodeData('C:/movies/final.MKV')).toEqual({ kind: 'output', path: 'C:/movies/final.MKV', extension: 'mkv' });
  });

  it('keeps the configured extension when the path has none', () => {
    expect(outputNodeData('C:/movies/final', 'mp4')).toEqual({ kind: 'output', path: 'C:/movies/final', extension: 'mp4' });
  });

  it('leaves the extension unset when neither the path nor the node names one', () => {
    expect(outputNodeData('C:/movies/final')).toEqual({ kind: 'output', path: 'C:/movies/final', extension: undefined });
  });
});
