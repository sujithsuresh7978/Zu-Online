import { Component } from 'react';

export default class SectionErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected render error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error(`[SectionErrorBoundary:${this.props.sectionName || 'Section'}]`, error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="panel-card"
          role="alert"
          style={{
            border: '1px solid #fecaca',
            background: '#fef2f2',
            color: '#991b1b',
            padding: 18,
            borderRadius: 14,
            margin: '12px 0',
          }}
        >
          <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>
            {this.props.sectionName ? `${this.props.sectionName} encountered an issue` : 'Something went wrong'}
          </h3>
          <p style={{ fontSize: 13, margin: '0 0 12px', color: '#7f1d1d' }}>
            {this.state.errorMessage}
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto', padding: '8px 14px', fontSize: 13 }}
              onClick={this.handleRetry}
            >
              Retry Section
            </button>
            <button
              type="button"
              className="nav-btn"
              style={{ padding: '8px 14px', fontSize: 13 }}
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
