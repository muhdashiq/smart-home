import React from 'react';

export default function GroceriesWidget({ board, widget }) {
  const items = board.shopping.filter(item=>!item.completedAt);
  const limit = ['S','M'].includes(widget.size) ? 2 : 8;
  return <section className="panel board-widget"><h2>Groceries</h2><strong>{items.length} to get</strong>
    {items.length > 0 && <ul>{items.slice(0,limit).map(item=><li key={item.id}>{item.title} {item.quantity}</li>)}</ul>}</section>;
}
