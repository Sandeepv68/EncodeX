import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ConvertWorkspace from '../ConvertWorkspace';
import { useConvertLayoutStore } from '../../stores/convertLayoutStore';

function rect(left: number, right: number): DOMRect {
  return {
    width: right - left,
    height: 800,
    left,
    top: 0,
    right,
    bottom: 800,
    x: left,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

function setWorkspaceBounds() {
  screen.getByTestId('convert-workspace').getBoundingClientRect = () => rect(0, 1000);
}

function renderWorkspace(showPreview = true) {
  render(
    <ConvertWorkspace
      formTitle="Form"
      previewTitle="Preview"
      formContent={<div>form body</div>}
      previewContent={<div>preview body</div>}
      showPreview={showPreview}
    />,
  );
}

describe('ConvertWorkspace', () => {
  beforeEach(() => {
    useConvertLayoutStore.getState().resetLayout();
  });

  it('renders both panels with drag and resize handles', () => {
    renderWorkspace();
    expect(screen.getByTestId('convert-form-panel')).toBeInTheDocument();
    expect(screen.getByTestId('convert-preview-panel')).toBeInTheDocument();
    expect(screen.getByTestId('convert-drag-form')).toHaveAttribute('aria-label', 'convert.dragPanel');
    expect(screen.getByTestId('convert-resize-form-e')).toHaveAttribute('aria-label', 'convert.resizePanel');
  });

  it('gives the form the full width when the preview is hidden', () => {
    renderWorkspace(false);
    expect(screen.getByTestId('convert-form-panel')).toHaveStyle({ flexBasis: '100%' });
    expect(screen.queryByTestId('convert-preview-panel')).not.toBeInTheDocument();
  });

  it('uses the default side-by-side widths when the preview is visible', () => {
    renderWorkspace();
    expect(screen.getByTestId('convert-form-panel')).toHaveStyle({ flexBasis: '64%' });
    expect(screen.getByTestId('convert-preview-panel')).toHaveStyle({ flexBasis: '36%' });
  });

  it('shows the dragged card and target, then reorders on release', () => {
    renderWorkspace();
    const formPanel = screen.getByTestId('convert-form-panel');
    const previewPanel = screen.getByTestId('convert-preview-panel');
    formPanel.getBoundingClientRect = () => rect(0, 600);
    previewPanel.getBoundingClientRect = () => rect(600, 1000);
    const handle = screen.getByTestId('convert-drag-form');
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 700, clientY: 120 });
    expect(formPanel).toHaveAttribute('data-dragging', 'true');
    expect(formPanel).toHaveStyle({ transform: 'translate(600px, 20px) scale(1.02)' });
    expect(previewPanel).toHaveAttribute('data-drop-target', 'true');
    expect(useConvertLayoutStore.getState().order).toEqual(['form', 'preview']);
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(useConvertLayoutStore.getState().order).toEqual(['preview', 'form']);
    expect(formPanel).not.toHaveAttribute('data-dragging');
    expect(previewPanel).not.toHaveAttribute('data-drop-target');
  });

  it('cancels a drag without reordering when the pointer is cancelled', () => {
    renderWorkspace();
    screen.getByTestId('convert-form-panel').getBoundingClientRect = () => rect(0, 600);
    screen.getByTestId('convert-preview-panel').getBoundingClientRect = () => rect(600, 1000);
    const handle = screen.getByTestId('convert-drag-form');
    fireEvent.pointerDown(handle, { pointerId: 3, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 3, clientX: 700, clientY: 100 });
    fireEvent.pointerCancel(handle, { pointerId: 3 });
    expect(useConvertLayoutStore.getState().order).toEqual(['form', 'preview']);
    expect(screen.getByTestId('convert-form-panel')).not.toHaveAttribute('data-dragging');
  });

  it('resizes a panel by dragging its east edge', () => {
    renderWorkspace();
    setWorkspaceBounds();
    const handle = screen.getByTestId('convert-resize-preview-e');
    fireEvent.pointerDown(handle, { pointerId: 2, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 2, clientX: 200, clientY: 100 });
    fireEvent.pointerUp(handle, { pointerId: 2 });
    expect(useConvertLayoutStore.getState().widths).toEqual({ form: 54, preview: 46 });
    expect(useConvertLayoutStore.getState().activePanel).toBe('preview');
  });

  it('supports keyboard resizing on the handles', () => {
    renderWorkspace();
    fireEvent.keyDown(screen.getByTestId('convert-resize-form-e'), { key: 'ArrowRight' });
    expect(useConvertLayoutStore.getState().widths).toEqual({ form: 65, preview: 35 });
  });

  it('supports keyboard reordering from the drag handle', () => {
    renderWorkspace();
    fireEvent.keyDown(screen.getByTestId('convert-drag-form'), { key: 'ArrowRight' });
    expect(useConvertLayoutStore.getState().order).toEqual(['preview', 'form']);
  });

  it('animates panels and releases pointer capture when a drag commits', () => {
    renderWorkspace();
    const formPanel = screen.getByTestId('convert-form-panel');
    const previewPanel = screen.getByTestId('convert-preview-panel');
    let formCalls = 0;
    let previewCalls = 0;
    formPanel.getBoundingClientRect = () => (formCalls++ === 0 ? rect(0, 600) : rect(600, 1000));
    previewPanel.getBoundingClientRect = () => (previewCalls++ === 0 ? rect(600, 1000) : rect(0, 600));
    formPanel.animate = vi.fn();
    previewPanel.animate = vi.fn();
    const handle = screen.getByTestId('convert-drag-form');
    handle.hasPointerCapture = () => true;
    handle.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 700, clientY: 120 });
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(formPanel.animate).toHaveBeenCalled();
    expect(handle.releasePointerCapture).toHaveBeenCalled();
  });

  it('ignores header drags that start on a button', () => {
    renderWorkspace();
    fireEvent.pointerDown(screen.getByTestId('convert-drag-form'), { pointerId: 4, button: 0, clientX: 10, clientY: 10 });
    expect(useConvertLayoutStore.getState().order).toEqual(['form', 'preview']);
  });

  it('starts a header drag from a non-button area', () => {
    renderWorkspace();
    fireEvent.pointerDown(screen.getByText('Form'), { pointerId: 5, button: 0, clientX: 10, clientY: 10 });
    expect(screen.getByTestId('convert-form-panel')).toHaveAttribute('data-dragging', 'true');
  });
});
