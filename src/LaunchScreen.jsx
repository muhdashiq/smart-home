import React from 'react';

export default function LaunchScreen({ children }) {
  return <main className="launch-screen"><p role="status">{children}</p></main>;
}
