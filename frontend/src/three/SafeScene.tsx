import { Component, Suspense, type ReactNode } from 'react'
import { supportsWebGL } from '@/lib/webgl'

/**
 * Shows a plain picture while the 3D code downloads, and keeps it when 3D is
 * switched off, not available, or fails to start.
 */
export class SafeScene extends Component<{ fallback: ReactNode; off?: boolean; children: ReactNode }, { failed: boolean }> {
  state = { failed: !supportsWebGL() }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed || this.props.off) return this.props.fallback
    return <Suspense fallback={this.props.fallback}>{this.props.children}</Suspense>
  }
}
