import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";

export default function NotFound() {
  return <main className="page"><EmptyState className="py-24" title="Page not found" detail="That address doesn't lead anywhere. If you were joining an auction, enter the room code instead." action={<><Link href="/rooms" className={buttonVariants()}>Enter a room code</Link><Link href="/" className={buttonVariants({ variant: "secondary" })}>Go home</Link></>} /></main>;
}
