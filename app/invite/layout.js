// Invite links are private, one-off URLs: keep them out of search results.
export const metadata = {
  title: 'Join a business',
  robots: { index: false, follow: false },
}

export default function InviteLayout({ children }) {
  return children
}
