import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import PageContainer from '../PageContainer';
import { useErrorStore } from '../../stores/errorStore';
import { ErrorCode } from '../../../shared/errors';

describe('PageContainer', () => {
  beforeEach(() => {
    useErrorStore.setState({ currentError: null, errorHistory: [] });
  });

  it('renders title and children', () => {
    render(
      <PageContainer title="Dashboard">
        <p>hello content</p>
      </PageContainer>,
    );
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('hello content')).toBeInTheDocument();
  });

  it('renders children without the wrapping paper when paper is false', () => {
    const { container } = render(
      <PageContainer title="Dashboard" paper={false}>
        <p>bare content</p>
      </PageContainer>,
    );
    const body = container.querySelector('.MuiPaper-root');
    expect(screen.getByText('bare content')).toBeInTheDocument();
    expect(body).toBeNull();
  });

  it('renders header actions to the right of the title', () => {
    render(
      <PageContainer title="Dashboard" headerActions={<button type="button">Action</button>}>
        <p>content</p>
      </PageContainer>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
  });

  it('omits the header when there is no title or header actions', () => {
    render(
      <PageContainer title="">
        <p>content</p>
      </PageContainer>,
    );
    expect(screen.getByText('content')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('renders an icon and an aside column', () => {
    render(
      <PageContainer title="Dashboard" icon={<span>icon</span>} aside={<span>aside</span>}>
        <p>content</p>
      </PageContainer>,
    );
    expect(screen.getByText('icon')).toBeInTheDocument();
    expect(screen.getByText('aside')).toBeInTheDocument();
  });

  it('renders header actions without a title', () => {
    render(
      <PageContainer title="" headerActions={<button type="button">Action</button>}>
        <p>content</p>
      </PageContainer>,
    );
    expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
  });

  it('does not render error UI when there is a current error', () => {
    useErrorStore.getState().showErrorMessage(ErrorCode.CONVERSION_FAILED, 'boom');
    render(
      <PageContainer title="Convert">
        <p>content</p>
      </PageContainer>,
    );
    expect(screen.queryByText(/The conversion process failed/)).not.toBeInTheDocument();
    expect(screen.queryByText('boom')).not.toBeInTheDocument();
  });
});
