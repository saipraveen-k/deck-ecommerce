import Link from 'next/link';
import { formatPrice, type Product } from '@/lib/shop';

/* Product pictures can come from any address an admin enters, so next/image can't be used here. */
/* eslint-disable @next/next/no-img-element */

export function ProductImage({ product, className = '' }: { product: Pick<Product, 'images'>; className?: string }) {
  const src = product.images?.[0]?.imageUrl;
  return src
    ? <img src={src} alt="" className={`aspect-[4/5] w-full object-cover ${className}`} />
    : <div className={`canvas aspect-[4/5] w-full ${className}`} />;
}

export function Price({ price, mrp }: { price: string; mrp: string }) {
  return (
    <span className="tabular-nums">
      <span className="font-semibold">{formatPrice(price)}</span>
      {Number(mrp) > Number(price) && <> <s className="text-slate"><span className="sr-only">was </span>{formatPrice(mrp)}</s></>}
    </span>
  );
}

export default function ProductCard({ product }: { product: Product }) {
  const variant = product.variants[0];
  const soldOut = product.variants.every((v) => v.stock <= 0);

  return (
    <Link href={`/product/${product.id}`} className="group block">
      <div className="overflow-hidden rounded-lg">
        <ProductImage product={product} className={soldOut ? 'opacity-50' : ''} />
      </div>
      <h3 className="mt-3 font-semibold leading-snug underline-offset-4 group-hover:underline">{product.name}</h3>
      <p className="mt-0.5">{soldOut ? 'Sold out' : variant && <Price {...variant} />}</p>
    </Link>
  );
}
