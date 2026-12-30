import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap py-16">
      <h1 className="title">There’s no page here</h1>
      <p className="mb-6 mt-2 text-slate">The link may be old, or the address may have a typo.</p>
      <Link href="/" className="btn btn-main">See everything in the shop</Link>
    </div>
  );
}
