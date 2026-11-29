'use client';

import dynamic from 'next/dynamic';
import { Component } from 'react';

const Scene = dynamic(() => import('./scene'), { ssr: false });

class SceneBoundary extends Component {
  state = { unavailable: false };
  static getDerivedStateFromError() { return { unavailable: true }; }
  render() { return this.state.unavailable ? null : this.props.children; }
}

export default function StudioViewport() {
  // Persistent canvas in the app layout, adapted from pmndrs/react-three-next.
  return (
    <div className="viewport" aria-hidden="true">
      <SceneBoundary><Scene /></SceneBoundary>
    </div>
  );
}
