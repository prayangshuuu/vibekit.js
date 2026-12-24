import Link from "next/link";

export default function NotFound() {
  return <main className="mx-auto max-w-lg px-6 py-20">
    <h1 className="page-title">Page not found</h1>
    <Link className="text-link mt-4 block" href="/">Go home</Link>
  </main>;
}
