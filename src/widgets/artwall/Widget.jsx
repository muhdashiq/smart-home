import React from 'react';
import './wall.css';
export default function ArtWall({ settings, board }) {
  const artwork = board.photos.filter(photo=>settings.source==='All shared photos' || /^art\s*:/i.test(photo.caption || ''));
  return <section className="panel board-widget artwall-tile"><h2>Kids’ art wall</h2>{artwork.length
    ? <div className="artwall-grid">{artwork.slice(0,4).map(photo=><figure key={photo.id}><img src={photo.image} alt={photo.caption || 'Shared artwork'}/>
        <figcaption>{photo.caption?.replace(/^art\s*:\s*/i,'')}</figcaption></figure>)}</div>
    : <p>Share a photo with a caption starting with “Art:” to show it here.</p>}</section>;
}
