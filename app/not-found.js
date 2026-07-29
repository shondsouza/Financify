import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f9f9ff] px-6">
      <div className="w-full max-w-md rounded-2xl border border-[#d4e0f8] bg-white p-8 text-center shadow-sm">
        <h2 className="text-2xl font-semibold text-[#041b3c]">Page not found</h2>
        <p className="mt-3 text-sm text-[#434654]">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#003d9b] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0052cc]"
        >
          Go back home
        </Link>
      </div>
    </div>
  )
}
