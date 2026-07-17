import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 py-10 text-center text-sm text-neutral-500">
      <p>&copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
      <div className="mt-2 flex justify-center gap-4">
        <Link href="/rules" className="hover:text-white">
          Rules & Terms
        </Link>
        <Link href="/privacy" className="hover:text-white">
          Privacy
        </Link>
      </div>
    </footer>
  );
}
