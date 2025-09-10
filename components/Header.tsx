import Link from 'next/link';
export default function Header(){
  return (<header className="container header">
    <Link href="/"><h2 style={{margin:0}}>Desi Finder 🇮🇳</h2></Link>
    <nav className="nav">
      <Link className="badge" href="/browse">Browse</Link>
      <Link className="badge" href="/about">About</Link>
    </nav>
  </header>);
}
