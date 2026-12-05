import React from 'react';

export default function NoteWidget({ settings }) {
  return <section className="panel board-widget"><h2>Note board</h2><p>{settings.text || 'No note yet.'}</p></section>;
}
