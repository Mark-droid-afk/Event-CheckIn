import Image from "next/image";
import Link from "next/link";
export default function Brand({ size = 40, href = "/" }: { size?: number; href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="GatePass home">
      <Image src="/logo.png" alt="" width={size} height={size} priority />
      <b>
        Gate<span>Pass</span>
      </b>
    </Link>
  );
}
