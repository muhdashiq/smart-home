import React, { useEffect, useRef, useState } from 'react';
import { DueBoard, PhotoFrame } from '../DisplayExtras';

export default function ScheduledHouseholdWidget({ widget, board, now, timeZone }) {
  const latest = useRef(board);
  latest.current = board;
  const [frame, setFrame] = useState(() => ({ board, index: 0 }));
  useEffect(() => {
    const timer = window.setInterval(() => setFrame(previous => ({
      board: latest.current, index: previous.index + 1,
    })), widget.seconds * 1000);
    return () => window.clearInterval(timer);
  }, [widget.seconds]);
  if (widget.type === 'todo') return <DueBoard board={frame.board} now={now} timeZone={timeZone} />;
  const photos = frame.board?.photos || [];
  const photo = photos[frame.index % Math.max(1, photos.length)];
  return <div key={photo?.id || 'empty'} className={'widget-content motion-' + widget.motion}><PhotoFrame photo={photo} /></div>;
}
