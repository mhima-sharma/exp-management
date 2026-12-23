// Renders the block format used in lib/articles.js (server component).
export default function ArticleBody({ blocks }) {
  return blocks.map((b, i) => {
    if (b.h) return <h2 key={i}>{b.h}</h2>;
    if (b.p) return <p key={i}>{b.p}</p>;
    if (b.ul) return <ul key={i}>{b.ul.map((x, j) => <li key={j}>{x}</li>)}</ul>;
    if (b.ol) return <ol key={i}>{b.ol.map((x, j) => <li key={j}>{x}</li>)}</ol>;
    return null;
  });
}
