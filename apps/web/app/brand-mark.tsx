import Image from 'next/image';

export function BrandMark({
  className = 'brand-mark',
}: {
  className?: string;
}) {
  return (
    <Image
      className={className}
      src="/nexus-logo.svg"
      alt=""
      width={32}
      height={32}
      priority
    />
  );
}
